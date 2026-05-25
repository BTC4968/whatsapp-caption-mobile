package com.whatsap_tran

import android.app.Activity
import android.content.Intent
import android.media.projection.MediaProjectionManager
import android.os.Build
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.module.annotations.ReactModule

@ReactModule(name = PlaybackCaptureModule.NAME)
class PlaybackCaptureModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext), ActivityEventListener {

  init {
    reactContext.addActivityEventListener(this)
    ProjectionHolder.init(reactContext)
    PlaybackCaptureService.reactContext = reactContext
  }

  override fun getName(): String = NAME

  @ReactMethod
  fun isSupported(promise: Promise) {
    promise.resolve(Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q)
  }

  @ReactMethod
  fun requestProjection(promise: Promise) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
      promise.reject("UNSUPPORTED", "Playback capture requires Android 10+")
      return
    }
    val activity = getCurrentActivity()
    if (activity == null) {
      promise.reject("NO_ACTIVITY", "Activity not available")
      return
    }
    if (ProjectionHolder.mediaProjection != null) {
      promise.resolve(true)
      return
    }
    try {
      val manager =
          activity.getSystemService(MediaProjectionManager::class.java)
      val intent = manager.createScreenCaptureIntent()
      ProjectionHolder.setPendingPromise(promise)
      activity.startActivityForResult(intent, ProjectionHolder.REQUEST_MEDIA_PROJECTION)
    } catch (e: Exception) {
      promise.reject("PROJECTION_ERROR", e.message, e)
    }
  }

  @ReactMethod
  fun startCapture(modelPath: String, promise: Promise) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
      promise.reject("UNSUPPORTED", "Playback capture requires Android 10+")
      return
    }
    if (ProjectionHolder.mediaProjection == null) {
      promise.reject("NO_PROJECTION", "Call requestProjection() first")
      return
    }
    val ctx = reactApplicationContext
    val serviceIntent =
        Intent(ctx, PlaybackCaptureService::class.java).apply {
          action = PlaybackCaptureService.ACTION_START
          putExtra(PlaybackCaptureService.EXTRA_MODEL_PATH, modelPath)
        }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      ctx.startForegroundService(serviceIntent)
    } else {
      ctx.startService(serviceIntent)
    }
    promise.resolve(true)
  }

  @ReactMethod
  fun stopCapture(promise: Promise) {
    val ctx = reactApplicationContext
    ctx.startService(
        Intent(ctx, PlaybackCaptureService::class.java).apply {
          action = PlaybackCaptureService.ACTION_STOP
        },
    )
    promise.resolve(true)
  }

  @ReactMethod
  fun releaseProjection(promise: Promise) {
    val ctx = reactApplicationContext
    ctx.startService(
        Intent(ctx, PlaybackCaptureService::class.java).apply {
          action = PlaybackCaptureService.ACTION_STOP
        },
    )
    ProjectionHolder.clearProjection()
    promise.resolve(true)
  }

  override fun onActivityResult(
      activity: Activity,
      requestCode: Int,
      resultCode: Int,
      data: Intent?,
  ) {
    ProjectionHolder.onActivityResult(requestCode, resultCode, data)
  }

  override fun onNewIntent(intent: Intent) {}

  companion object {
    const val NAME = "PlaybackCapture"
  }
}
