package com.example.linkchat

import android.content.res.Configuration
import android.os.Build
import android.util.Log
import androidx.activity.result.contract.ActivityResultContracts
import io.flutter.embedding.android.FlutterFragmentActivity
import io.flutter.embedding.engine.FlutterEngine

class MainActivity : FlutterFragmentActivity() {
  private var screenShareController: ScreenShareController? = null
  private var pipController: PipController? = null

  private val screenCaptureLauncher =
    registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
      Log.i(
        TAG,
        "screenCaptureLauncher result=${result.resultCode} hasData=${result.data != null}",
      )
      screenShareController?.onPermissionResult(result.resultCode, result.data)
      // Mantener suppress un momento lo gestiona Dart; aquí solo limpiamos nativo si hace falta.
      pipController?.setSuppressed(false)
    }

  override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
    super.configureFlutterEngine(flutterEngine)

    // PiP primero: hace falta para bloquear auto-enter antes del diálogo de captura.
    pipController = PipController(this, flutterEngine)

    screenShareController = ScreenShareController(
      this,
      flutterEngine,
    ) { intent ->
      // Si PiP auto-enter sigue activo, el sistema cancela MediaProjection sin mostrar diálogo.
      pipController?.prepareForScreenCapturePermission()
      Log.i(TAG, "Launching MediaProjection permission dialog")
      screenCaptureLauncher.launch(intent)
    }
  }

  override fun onUserLeaveHint() {
    if (screenShareController?.isPermissionPending == true) {
      Log.i(TAG, "Skip PiP: screen capture permission pending")
      return
    }
    if (pipController?.isSuppressed == true) {
      Log.i(TAG, "Skip PiP: suppressed")
      return
    }
    super.onUserLeaveHint()
    pipController?.onUserLeaveHint()
  }

  override fun onPictureInPictureModeChanged(
    isInPictureInPictureMode: Boolean,
    newConfig: Configuration,
  ) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      super.onPictureInPictureModeChanged(isInPictureInPictureMode, newConfig)
    }
    pipController?.onPipModeChanged(isInPictureInPictureMode)
  }

  @Deprecated("Deprecated in Java")
  override fun onPictureInPictureModeChanged(isInPictureInPictureMode: Boolean) {
    super.onPictureInPictureModeChanged(isInPictureInPictureMode)
    pipController?.onPipModeChanged(isInPictureInPictureMode)
  }

  override fun cleanUpFlutterEngine(flutterEngine: FlutterEngine) {
    pipController?.dispose()
    pipController = null
    screenShareController?.stop()
    screenShareController = null
    super.cleanUpFlutterEngine(flutterEngine)
  }

  companion object {
    private const val TAG = "LinkChatScreen"
  }
}
