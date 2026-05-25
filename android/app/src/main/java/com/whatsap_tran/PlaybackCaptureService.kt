package com.whatsap_tran

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioPlaybackCaptureConfiguration
import android.media.AudioRecord
import android.media.projection.MediaProjection
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.os.IBinder
import android.util.Log
import androidx.core.app.NotificationCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.modules.core.DeviceEventManagerModule
import org.json.JSONObject
import org.vosk.Model
import org.vosk.Recognizer

class PlaybackCaptureService : Service() {

  private var audioThread: HandlerThread? = null
  private var audioHandler: Handler? = null
  private var audioRecord: AudioRecord? = null
  private var model: Model? = null
  private var recognizer: Recognizer? = null
  private var running = false
  private var lastPartialEmit = 0L

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    when (intent?.action) {
      ACTION_STOP -> {
        stopCapture()
        stopSelf()
        return START_NOT_STICKY
      }
      ACTION_START -> {
        val modelPath = intent.getStringExtra(EXTRA_MODEL_PATH)
        if (modelPath.isNullOrBlank()) {
          emitError("Model path missing")
          stopSelf()
          return START_NOT_STICKY
        }
        val projection = ProjectionHolder.mediaProjection
        if (projection == null) {
          emitError("Media projection not granted")
          stopSelf()
          return START_NOT_STICKY
        }
        startForeground(NOTIFICATION_ID, buildNotification())
        startCapture(projection, modelPath)
        return START_STICKY
      }
    }
    return START_NOT_STICKY
  }

  override fun onDestroy() {
    stopCapture()
    super.onDestroy()
  }

  private fun startCapture(projection: MediaProjection, modelPath: String) {
    if (running) {
      return
    }
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
      emitError("Playback capture requires Android 10+")
      return
    }
    try {
      model = Model(modelPath)
      recognizer = Recognizer(model, SAMPLE_RATE.toFloat())
      val config =
          AudioPlaybackCaptureConfiguration.Builder(projection)
              .addMatchingUsage(AudioAttributes.USAGE_MEDIA)
              .addMatchingUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION)
              .addMatchingUsage(AudioAttributes.USAGE_UNKNOWN)
              .build()
      val format =
          AudioFormat.Builder()
              .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
              .setSampleRate(SAMPLE_RATE)
              .setChannelMask(AudioFormat.CHANNEL_IN_MONO)
              .build()
      val minBuffer =
          AudioRecord.getMinBufferSize(
              SAMPLE_RATE,
              AudioFormat.CHANNEL_IN_MONO,
              AudioFormat.ENCODING_PCM_16BIT,
          )
      val bufferSize = minBuffer.coerceAtLeast(SAMPLE_RATE * 2)
      audioRecord =
          AudioRecord.Builder()
              .setAudioFormat(format)
              .setAudioPlaybackCaptureConfig(config)
              .setBufferSizeInBytes(bufferSize)
              .build()
      if (audioRecord?.state != AudioRecord.STATE_INITIALIZED) {
        emitError("AudioRecord failed to initialize")
        stopCapture()
        stopSelf()
        return
      }
      running = true
      audioThread = HandlerThread("WaCapPlaybackCapture").also { it.start() }
      audioHandler = Handler(audioThread!!.looper)
      audioRecord?.startRecording()
      audioHandler?.post { readLoop(bufferSize) }
    } catch (e: Exception) {
      Log.e(TAG, "startCapture failed", e)
      emitError(e.message ?: "Failed to start playback capture")
      stopCapture()
      stopSelf()
    }
  }

  private fun readLoop(bufferSize: Int) {
    val buffer = ByteArray(bufferSize)
    val rec = audioRecord ?: return
    val recog = recognizer ?: return
    while (running) {
      val read = rec.read(buffer, 0, buffer.size)
      if (read <= 0) {
        continue
      }
      try {
        if (recog.acceptWaveForm(buffer, read)) {
          parseAndEmit(recog.getResult(), "text")?.let { emitResult(it) }
        } else {
          val now = System.currentTimeMillis()
          if (now - lastPartialEmit > 300) {
            lastPartialEmit = now
            parseAndEmit(recog.getPartialResult(), "partial")?.let { emitPartial(it) }
          }
        }
      } catch (e: Exception) {
        Log.e(TAG, "recognizer error", e)
        emitError(e.message ?: "Recognition error")
        break
      }
    }
  }

  private fun parseAndEmit(json: String, key: String): String? {
    return try {
      val text = JSONObject(json).optString(key, "")
      if (text.isBlank()) null else text
    } catch (_: Exception) {
      null
    }
  }

  private fun stopCapture() {
    running = false
    audioHandler?.removeCallbacksAndMessages(null)
    audioThread?.quitSafely()
    audioThread = null
    audioHandler = null
    try {
      audioRecord?.stop()
    } catch (_: Exception) {
    }
    try {
      audioRecord?.release()
    } catch (_: Exception) {
    }
    audioRecord = null
    try {
      recognizer?.close()
    } catch (_: Exception) {
    }
    recognizer = null
    try {
      model?.close()
    } catch (_: Exception) {
    }
    model = null
  }

  private fun buildNotification(): Notification {
    createChannel()
    return NotificationCompat.Builder(this, CHANNEL_ID)
        .setContentTitle("WaCap")
        .setContentText("Capturing app audio for captions")
        .setSmallIcon(R.mipmap.ic_launcher)
        .setOngoing(true)
        .build()
  }

  private fun createChannel() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val channel =
          NotificationChannel(
              CHANNEL_ID,
              "WaCap playback capture",
              NotificationManager.IMPORTANCE_LOW,
          )
      val nm = getSystemService(NotificationManager::class.java)
      nm.createNotificationChannel(channel)
    }
  }

  private fun emitPartial(text: String) {
    emit(EVENT_PARTIAL, text)
  }

  private fun emitResult(text: String) {
    emit(EVENT_RESULT, text)
  }

  private fun emitError(message: String) {
    emit(EVENT_ERROR, message)
  }

  private fun emit(event: String, data: String) {
    val ctx = reactContext ?: return
    val map = Arguments.createMap()
    map.putString("text", data)
    ctx.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
        .emit(event, map)
  }

  companion object {
    const val TAG = "PlaybackCaptureService"
    const val ACTION_START = "com.whatsap_tran.PLAYBACK_START"
    const val ACTION_STOP = "com.whatsap_tran.PLAYBACK_STOP"
    const val EXTRA_MODEL_PATH = "modelPath"
    const val CHANNEL_ID = "wacap_playback_capture"
    const val NOTIFICATION_ID = 4107
    const val SAMPLE_RATE = 16000

    const val EVENT_PARTIAL = "PlaybackCapturePartial"
    const val EVENT_RESULT = "PlaybackCaptureResult"
    const val EVENT_ERROR = "PlaybackCaptureError"

    @Volatile var reactContext: ReactApplicationContext? = null
  }
}
