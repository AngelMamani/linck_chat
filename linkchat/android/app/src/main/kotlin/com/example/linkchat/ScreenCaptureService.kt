package com.example.linkchat

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat

/**
 * Foreground service requerido en Android 10+ / 14 para MediaProjection.
 * Debe estar en foreground ANTES de llamar a getMediaProjection().
 */
class ScreenCaptureService : Service() {
  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == ACTION_STOP) {
      isRunningInForeground = false
      stopForeground(STOP_FOREGROUND_REMOVE)
      stopSelf()
      return START_NOT_STICKY
    }

    try {
      ensureChannel()
      val notification = buildNotification()
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        startForeground(
          NOTIFICATION_ID,
          notification,
          ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION,
        )
      } else {
        startForeground(NOTIFICATION_ID, notification)
      }
      isRunningInForeground = true
      Log.i(TAG, "FGS mediaProjection in foreground")
      notifyReady()
    } catch (e: Exception) {
      Log.e(TAG, "startForeground failed", e)
      isRunningInForeground = false
      notifyError(e.message ?: "startForeground failed")
      stopSelf()
    }
    return START_STICKY
  }

  override fun onDestroy() {
    isRunningInForeground = false
    super.onDestroy()
  }

  private fun ensureChannel() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val manager = getSystemService(NotificationManager::class.java) ?: return
    val channel = NotificationChannel(
      CHANNEL_ID,
      "Compartir pantalla",
      NotificationManager.IMPORTANCE_LOW,
    ).apply {
      description = "LinkChat está compartiendo toda la pantalla"
    }
    manager.createNotificationChannel(channel)
  }

  private fun buildNotification(): Notification {
    val launch = packageManager.getLaunchIntentForPackage(packageName)
    val pending = PendingIntent.getActivity(
      this,
      0,
      launch,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
    return NotificationCompat.Builder(this, CHANNEL_ID)
      .setContentTitle("LinkChat")
      .setContentText("Compartiendo pantalla completa")
      .setSmallIcon(android.R.drawable.ic_menu_camera)
      .setContentIntent(pending)
      .setOngoing(true)
      .setCategory(NotificationCompat.CATEGORY_SERVICE)
      .build()
  }

  companion object {
    private const val TAG = "LinkChatScreen"
    const val CHANNEL_ID = "linkchat_screen_share"
    const val NOTIFICATION_ID = 4421
    const val ACTION_STOP = "com.example.linkchat.STOP_SCREEN_CAPTURE"

    @Volatile
    var isRunningInForeground: Boolean = false
      private set

    private val mainHandler = Handler(Looper.getMainLooper())
    private var readyCallback: (() -> Unit)? = null
    private var errorCallback: ((String) -> Unit)? = null
    private var requestToken: Int = 0

    fun startAndWait(
      context: android.content.Context,
      onReady: () -> Unit,
      onError: (String) -> Unit,
    ) {
      if (isRunningInForeground) {
        mainHandler.post(onReady)
        return
      }
      val token = ++requestToken
      readyCallback = onReady
      errorCallback = onError
      ContextCompat.startForegroundService(
        context,
        Intent(context, ScreenCaptureService::class.java),
      )
      mainHandler.postDelayed({
        if (token != requestToken) return@postDelayed
        if (readyCallback == null) return@postDelayed
        val cb = errorCallback
        readyCallback = null
        errorCallback = null
        cb?.invoke("Timeout iniciando servicio de captura")
      }, 5_000L)
    }

    private fun notifyReady() {
      mainHandler.post {
        val cb = readyCallback
        readyCallback = null
        errorCallback = null
        requestToken++
        cb?.invoke()
      }
    }

    private fun notifyError(message: String) {
      mainHandler.post {
        val cb = errorCallback
        readyCallback = null
        errorCallback = null
        requestToken++
        cb?.invoke(message)
      }
    }
  }
}
