package com.example.linkchat

import android.app.Activity
import android.app.PictureInPictureParams
import android.app.PendingIntent
import android.app.RemoteAction
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.graphics.drawable.Icon
import android.os.Build
import android.util.Log
import android.util.Rational
import androidx.annotation.RequiresApi
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

/**
 * Picture-in-Picture del sistema (estilo Google Meet)
 * al salir del aplicativo con Home / cambiar de app.
 */
class PipController(
  private val activity: Activity,
  flutterEngine: FlutterEngine,
) {
  private val channel = MethodChannel(
    flutterEngine.dartExecutor.binaryMessenger,
    CHANNEL,
  )

  /** true mientras hay llamada activa: entrar a PiP al ir a background. */
  var autoEnterEnabled: Boolean = false
    private set

  /** Bloquea PiP (p.ej. mientras se pide permiso de captura de pantalla). */
  var isSuppressed: Boolean = false
    private set

  private var actionsReceiver: BroadcastReceiver? = null

  init {
    channel.setMethodCallHandler { call, result ->
      when (call.method) {
        "setAutoEnterEnabled" -> {
          autoEnterEnabled = call.arguments == true
          updatePipParams()
          result.success(null)
        }
        "setSuppressed" -> {
          isSuppressed = call.arguments == true
          updatePipParams()
          result.success(null)
        }
        "enter" -> result.success(enterPip())
        "isInPip" -> result.success(
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            activity.isInPictureInPictureMode
          } else {
            false
          },
        )
        "isSupported" -> result.success(
          Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
            activity.packageManager.hasSystemFeature(
              android.content.pm.PackageManager.FEATURE_PICTURE_IN_PICTURE,
            ),
        )
        else -> result.notImplemented()
      }
    }
    registerActionsReceiver()
    updatePipParams()
  }

  fun setSuppressed(value: Boolean) {
    isSuppressed = value
    updatePipParams()
  }

  /**
   * Antes de MediaProjection: desactiva auto-enter PiP de forma forzada.
   * Si no, Android 12+ entra a PiP al abrir el diálogo y lo cancela al instante.
   */
  fun prepareForScreenCapturePermission() {
    isSuppressed = true
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    try {
      val builder = PictureInPictureParams.Builder()
        .setAspectRatio(Rational(9, 16))
        .setActions(buildActions())
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        builder.setAutoEnterEnabled(false)
        builder.setSeamlessResizeEnabled(true)
      }
      activity.setPictureInPictureParams(builder.build())
      Log.i(TAG, "PiP auto-enter forced OFF for screen capture")
    } catch (e: Exception) {
      Log.w(TAG, "prepareForScreenCapturePermission failed", e)
    }
  }

  fun updatePipParams() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    try {
      activity.setPictureInPictureParams(buildParams())
    } catch (_: Exception) {
    }
  }

  fun enterPip(): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return false
    if (!autoEnterEnabled || isSuppressed) return false
    return try {
      activity.enterPictureInPictureMode(buildParams())
    } catch (_: Exception) {
      false
    }
  }

  /** Android < 12: al pulsar Home. */
  fun onUserLeaveHint() {
    if (!autoEnterEnabled || isSuppressed) return
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      return
    }
    enterPip()
  }

  fun onPipModeChanged(isInPip: Boolean) {
    try {
      channel.invokeMethod("onPipModeChanged", isInPip)
    } catch (_: Exception) {
    }
    updatePipParams()
  }

  fun dispose() {
    autoEnterEnabled = false
    try {
      actionsReceiver?.let { activity.unregisterReceiver(it) }
    } catch (_: Exception) {
    }
    actionsReceiver = null
    channel.setMethodCallHandler(null)
  }

  @RequiresApi(Build.VERSION_CODES.O)
  private fun buildParams(): PictureInPictureParams {
    val builder = PictureInPictureParams.Builder()
      .setAspectRatio(Rational(9, 16))
      .setActions(buildActions())

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      builder.setAutoEnterEnabled(autoEnterEnabled && !isSuppressed)
      builder.setSeamlessResizeEnabled(true)
    }
    return builder.build()
  }

  @RequiresApi(Build.VERSION_CODES.O)
  private fun buildActions(): List<RemoteAction> {
    val hangup = RemoteAction(
      Icon.createWithResource(activity, android.R.drawable.ic_menu_call),
      "Colgar",
      "Salir de la llamada",
      PendingIntent.getBroadcast(
        activity,
        1,
        Intent(ACTION_HANGUP).setPackage(activity.packageName),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      ),
    )
    return listOf(hangup)
  }

  private fun registerActionsReceiver() {
    if (actionsReceiver != null) return
    actionsReceiver = object : BroadcastReceiver() {
      override fun onReceive(context: Context?, intent: Intent?) {
        if (intent?.action == ACTION_HANGUP) {
          try {
            channel.invokeMethod("onPipHangup", null)
          } catch (_: Exception) {
          }
        }
      }
    }
    val filter = IntentFilter(ACTION_HANGUP)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      activity.registerReceiver(actionsReceiver, filter, Context.RECEIVER_NOT_EXPORTED)
    } else {
      @Suppress("UnspecifiedRegisterReceiverFlag")
      activity.registerReceiver(actionsReceiver, filter)
    }
  }

  companion object {
    private const val TAG = "LinkChatScreen"
    const val CHANNEL = "linkchat/pip"
    const val ACTION_HANGUP = "com.example.linkchat.PIP_HANGUP"
  }
}
