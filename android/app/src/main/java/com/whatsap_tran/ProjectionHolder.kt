package com.whatsap_tran

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import com.facebook.react.bridge.Promise

object ProjectionHolder {
  const val REQUEST_MEDIA_PROJECTION = 9107

  private var appContext: Context? = null
  var mediaProjection: MediaProjection? = null
    private set

  private var pendingPromise: Promise? = null

  fun init(context: Context) {
    appContext = context.applicationContext
  }

  fun setPendingPromise(promise: Promise) {
    pendingPromise = promise
  }

  fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
    if (requestCode != REQUEST_MEDIA_PROJECTION) {
      return
    }
    val promise = pendingPromise
    pendingPromise = null
    if (promise == null) {
      return
    }
    if (resultCode != Activity.RESULT_OK || data == null) {
      promise.reject("PROJECTION_DENIED", "Screen/audio capture permission was denied")
      return
    }
    val ctx = appContext
    if (ctx == null) {
      promise.reject("NO_CONTEXT", "Application context not ready")
      return
    }
    try {
      mediaProjection?.stop()
      val manager =
          ctx.getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
      mediaProjection = manager.getMediaProjection(resultCode, data)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("PROJECTION_ERROR", e.message, e)
    }
  }

  fun clearProjection() {
    mediaProjection?.stop()
    mediaProjection = null
  }
}
