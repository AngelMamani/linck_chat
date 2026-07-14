package com.example.linkchat

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.PixelFormat
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.media.Image
import android.media.ImageReader
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.os.Handler
import android.os.HandlerThread
import android.os.Looper
import android.util.Base64
import android.util.DisplayMetrics
import android.util.Log
import android.view.WindowManager
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.EventChannel
import io.flutter.plugin.common.MethodChannel
import java.io.ByteArrayOutputStream
import java.nio.ByteBuffer

/**
 * Captura nativa de TODA la pantalla del dispositivo (MediaProjection).
 */
class ScreenShareController(
  private val activity: Activity,
  flutterEngine: FlutterEngine,
  private val launchPermission: (Intent) -> Unit,
) : EventChannel.StreamHandler {

  private val methodChannel = MethodChannel(
    flutterEngine.dartExecutor.binaryMessenger,
    METHOD_CHANNEL,
  )
  private val eventChannel = EventChannel(
    flutterEngine.dartExecutor.binaryMessenger,
    EVENT_CHANNEL,
  )

  private var eventSink: EventChannel.EventSink? = null
  private var pendingResult: MethodChannel.Result? = null

  private var mediaProjection: MediaProjection? = null
  private var virtualDisplay: VirtualDisplay? = null
  private var imageReader: ImageReader? = null
  private var captureThread: HandlerThread? = null
  private var captureHandler: Handler? = null
  private val mainHandler = Handler(Looper.getMainLooper())

  private var lastFrameAtMs = 0L
  private var capturing = false

  /** true mientras el diálogo de captura está abierto (para no entrar a PiP). */
  @Volatile
  var isPermissionPending: Boolean = false
    private set

  init {
    eventChannel.setStreamHandler(this)
    methodChannel.setMethodCallHandler { call, result ->
      when (call.method) {
        "start" -> start(result)
        "stop" -> {
          stop()
          result.success(null)
        }
        "isSupported" -> result.success(true)
        else -> result.notImplemented()
      }
    }
  }

  private fun start(result: MethodChannel.Result) {
    Log.i(TAG, "start() capturing=$capturing pending=${pendingResult != null}")
    if (capturing) {
      result.success(true)
      return
    }
    if (pendingResult != null) {
      result.error("busy", "Ya hay una solicitud de captura en curso.", null)
      return
    }
    pendingResult = result
    isPermissionPending = true
    try {
      val manager =
        activity.getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
      launchPermission(manager.createScreenCaptureIntent())
      Log.i(TAG, "permission intent launched")
    } catch (e: Exception) {
      Log.e(TAG, "start failed", e)
      isPermissionPending = false
      pendingResult = null
      result.error("start_failed", e.message, null)
    }
  }

  fun onPermissionResult(resultCode: Int, data: Intent?) {
    Log.i(TAG, "onPermissionResult code=$resultCode data=${data != null}")
    val result = pendingResult
    if (result == null) {
      Log.w(TAG, "Ignoring duplicate/empty permission result")
      isPermissionPending = false
      return
    }
    pendingResult = null
    isPermissionPending = false

    if (resultCode != Activity.RESULT_OK || data == null) {
      Log.w(TAG, "permission denied or cancelled")
      result.success(false)
      return
    }

    // Android 14+: el FGS mediaProjection debe estar en foreground ANTES de getMediaProjection.
    // No bloquear el hilo principal con sleep (impediría que el servicio arranque).
    ScreenCaptureService.startAndWait(
      activity,
      onReady = {
        try {
          beginProjection(resultCode, data, result)
        } catch (e: Exception) {
          Log.e(TAG, "beginProjection failed", e)
          stop()
          result.error("start_failed", e.message, null)
        }
      },
      onError = { message ->
        Log.e(TAG, "FGS failed: $message")
        stop()
        result.error("start_failed", message, null)
      },
    )
  }

  private fun beginProjection(
    resultCode: Int,
    data: Intent,
    result: MethodChannel.Result,
  ) {
    val manager =
      activity.getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
    mediaProjection = manager.getMediaProjection(resultCode, data)
    val projection = mediaProjection
    if (projection == null) {
      stop()
      result.error("start_failed", "MediaProjection nulo", null)
      return
    }
    projection.registerCallback(
      object : MediaProjection.Callback() {
        override fun onStop() {
          mainHandler.post {
            Log.i(TAG, "MediaProjection stopped by system")
            stop()
            try {
              methodChannel.invokeMethod("onStopped", null)
            } catch (_: Exception) {
            }
          }
        }
      },
      mainHandler,
    )
    beginCapture()
    capturing = true
    Log.i(TAG, "capture started OK")
    result.success(true)
  }

  private fun beginCapture() {
    val projection = mediaProjection ?: return
    val metrics = DisplayMetrics()
    val wm = activity.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    @Suppress("DEPRECATION")
    wm.defaultDisplay.getRealMetrics(metrics)

    var width = metrics.widthPixels
    var height = metrics.heightPixels
    val maxW = 540
    if (width > maxW) {
      val scale = maxW.toFloat() / width.toFloat()
      width = maxW
      height = (height * scale).toInt().coerceAtLeast(2)
      if (width % 2 != 0) width -= 1
      if (height % 2 != 0) height -= 1
    }

    captureThread = HandlerThread("LinkChatScreenCapture").also { it.start() }
    captureHandler = Handler(captureThread!!.looper)

    imageReader = ImageReader.newInstance(width, height, PixelFormat.RGBA_8888, 2)
    imageReader?.setOnImageAvailableListener({ reader ->
      val image = reader.acquireLatestImage() ?: return@setOnImageAvailableListener
      try {
        val now = System.currentTimeMillis()
        if (now - lastFrameAtMs < FRAME_INTERVAL_MS) return@setOnImageAvailableListener
        lastFrameAtMs = now
        val jpegB64 = imageToJpegBase64(image) ?: return@setOnImageAvailableListener
        val payload = hashMapOf<String, Any>(
          "b64" to jpegB64,
          "w" to image.width,
          "h" to image.height,
        )
        mainHandler.post {
          eventSink?.success(payload)
        }
      } finally {
        image.close()
      }
    }, captureHandler)

    val density = metrics.densityDpi.coerceAtLeast(160)
    virtualDisplay = projection.createVirtualDisplay(
      "LinkChatScreenShare",
      width,
      height,
      density,
      DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR,
      imageReader?.surface,
      null,
      captureHandler,
    )
  }

  private fun imageToJpegBase64(image: Image): String? {
    val plane = image.planes.firstOrNull() ?: return null
    val buffer: ByteBuffer = plane.buffer.duplicate()
    val pixelStride = plane.pixelStride
    val rowStride = plane.rowStride
    val rowPadding = rowStride - pixelStride * image.width

    val bitmapWidth = image.width + if (pixelStride > 0) rowPadding / pixelStride else 0
    val bitmap = Bitmap.createBitmap(
      bitmapWidth.coerceAtLeast(image.width),
      image.height,
      Bitmap.Config.ARGB_8888,
    )
    buffer.rewind()
    bitmap.copyPixelsFromBuffer(buffer)
    val cropped =
      if (bitmap.width == image.width) {
        bitmap
      } else {
        Bitmap.createBitmap(bitmap, 0, 0, image.width, image.height).also {
          if (it !== bitmap) bitmap.recycle()
        }
      }

    val out = ByteArrayOutputStream()
    cropped.compress(Bitmap.CompressFormat.JPEG, JPEG_QUALITY, out)
    cropped.recycle()
    return Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
  }

  fun stop() {
    capturing = false
    isPermissionPending = false
    try {
      virtualDisplay?.release()
    } catch (_: Exception) {
    }
    virtualDisplay = null
    try {
      imageReader?.setOnImageAvailableListener(null, null)
      imageReader?.close()
    } catch (_: Exception) {
    }
    imageReader = null
    try {
      mediaProjection?.stop()
    } catch (_: Exception) {
    }
    mediaProjection = null
    captureThread?.quitSafely()
    captureThread = null
    captureHandler = null

    val stopIntent = Intent(activity, ScreenCaptureService::class.java).apply {
      action = ScreenCaptureService.ACTION_STOP
    }
    try {
      activity.startService(stopIntent)
    } catch (_: Exception) {
      try {
        activity.stopService(Intent(activity, ScreenCaptureService::class.java))
      } catch (_: Exception) {
      }
    }
  }

  override fun onListen(arguments: Any?, events: EventChannel.EventSink?) {
    eventSink = events
  }

  override fun onCancel(arguments: Any?) {
    eventSink = null
  }

  companion object {
    private const val TAG = "LinkChatScreen"
    const val METHOD_CHANNEL = "linkchat/screen_share"
    const val EVENT_CHANNEL = "linkchat/screen_share_frames"
    const val REQUEST_CODE = 9911
    const val FRAME_INTERVAL_MS = 150L
    const val JPEG_QUALITY = 40
  }
}
