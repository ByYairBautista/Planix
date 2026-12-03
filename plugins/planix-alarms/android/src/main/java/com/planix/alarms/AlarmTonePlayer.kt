package com.planix.alarms

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.os.Build
import kotlin.math.PI
import kotlin.math.min
import kotlin.math.sin

/**
 * Genera y reproduce los tonos de alarma con AudioTrack, equivalente a los
 * sonidos sintetizados con Web Audio API en la PWA. Se detiene al llegar a la
 * duración configurada o al llamar a stop().
 */
class AlarmTonePlayer(
  private val sound: String,
  private val volume: Float,
  private val durationSeconds: Int,
  private val repeatCount: Int,
) {

  private var track: AudioTrack? = null
  private var thread: Thread? = null
  @Volatile private var playing = false

  fun start() {
    if (playing) return
    playing = true
    thread = Thread { runPlayer() }.also { it.start() }
  }

  fun stop() {
    playing = false
    thread?.interrupt()
    thread = null
    try {
      track?.stop()
    } catch (_: Exception) {
      // Ya detenido.
    }
    try {
      track?.release()
    } catch (_: Exception) {
      // Ignorado.
    }
    track = null
  }

  private fun runPlayer() {
    val sampleRate = 44100
    val buffer = buildBuffer(sampleRate)
    if (buffer.isEmpty()) return

    val minBuffer = AudioTrack.getMinBufferSize(
      sampleRate,
      AudioFormat.CHANNEL_OUT_MONO,
      AudioFormat.ENCODING_PCM_16BIT,
    )
    val bufferSize = maxOf(if (minBuffer > 0) minBuffer else sampleRate * 2, buffer.size * 2)

    val builder = AudioTrack.Builder()
      .setAudioAttributes(
        AudioAttributes.Builder()
          .setUsage(AudioAttributes.USAGE_ALARM)
          .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
          .build(),
      )
      .setAudioFormat(
        AudioFormat.Builder()
          .setSampleRate(sampleRate)
          .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
          .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
          .build(),
      )
      .setBufferSizeInBytes(bufferSize)
      .setTransferMode(AudioTrack.MODE_STREAM)

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      builder.setPerformanceMode(AudioTrack.PERFORMANCE_MODE_LOW_LATENCY)
    }

    val audioTrack = builder.build()
    track = audioTrack
    audioTrack.play()

    val maxRepeats = if (repeatCount > 0) repeatCount else 1
    val endAt = System.currentTimeMillis() + durationSeconds * 1000L
    var repeats = 0

    try {
      while (playing && repeats < maxRepeats && System.currentTimeMillis() < endAt) {
        var offset = 0
        while (offset < buffer.size && playing && System.currentTimeMillis() < endAt) {
          val chunk = min(buffer.size - offset, 4096)
          val written = audioTrack.write(buffer, offset, chunk)
          if (written < 0) return
          offset += written
        }
        repeats += 1
      }
    } catch (_: Exception) {
      // El AudioTrack puede liberarse durante una llamada a stop().
    } finally {
      try {
        audioTrack.stop()
      } catch (_: Exception) {
        // Ignorado.
      }
      try {
        audioTrack.release()
      } catch (_: Exception) {
        // Ignorado.
      }
      if (track === audioTrack) track = null
      playing = false
    }
  }

  private fun buildBuffer(sampleRate: Int): ShortArray {
    val totalSeconds = when (sound) {
      "gentle", "calm" -> 3.6
      "beep" -> 1.75
      else -> 2.95
    }
    val count = (totalSeconds * sampleRate).toInt()
    val accumulated = DoubleArray(count)
    val amplitude = volume.coerceIn(0f, 1f)

    when (sound) {
      "gentle" -> {
        addChord(accumulated, sampleRate, 0.0, listOf(523.25, 659.25, 783.99), 0.8, amplitude * 0.5)
        addChord(accumulated, sampleRate, 1.2, listOf(659.25, 783.99, 1046.5), 0.8, amplitude * 0.4)
        addChord(accumulated, sampleRate, 2.4, listOf(783.99, 1046.5, 1318.51), 1.2, amplitude * 0.5)
      }
      "calm" -> {
        addTone(accumulated, sampleRate, 0.0, 329.63, 1.5, amplitude * 0.4)
        addTone(accumulated, sampleRate, 0.8, 415.30, 1.5, amplitude * 0.35)
        addTone(accumulated, sampleRate, 1.6, 523.25, 2.0, amplitude * 0.4)
      }
      "beep" -> {
        for (index in 0 until 5) {
          addTone(accumulated, sampleRate, index * 0.35, 900.0, 0.2, amplitude * 0.7)
        }
      }
      else -> {
        for (index in 0 until 6) {
          addTone(accumulated, sampleRate, index * 0.45, 880.0, 0.25, amplitude * 0.6, square = true)
          addTone(accumulated, sampleRate, index * 0.45 + 0.25, 660.0, 0.25, amplitude * 0.6, square = true)
        }
      }
    }

    return ShortArray(count) { index ->
      val value = accumulated[index].coerceIn(-1.0, 1.0)
      (value * Short.MAX_VALUE).toInt().toShort()
    }
  }

  private fun addChord(
    out: DoubleArray,
    sampleRate: Int,
    startSec: Double,
    frequencies: List<Double>,
    durationSec: Double,
    amplitude: Double,
  ) {
    val perTone = amplitude / frequencies.size
    frequencies.forEach { frequency ->
      addTone(out, sampleRate, startSec, frequency, durationSec, perTone)
    }
  }

  private fun addTone(
    out: DoubleArray,
    sampleRate: Int,
    startSec: Double,
    frequency: Double,
    durationSec: Double,
    amplitude: Double,
    square: Boolean = false,
  ) {
    val start = (startSec * sampleRate).toInt()
    val length = (durationSec * sampleRate).toInt()
    val fade = min((0.02 * sampleRate).toInt(), length / 4)
    for (index in 0 until length) {
      val target = start + index
      if (target < 0 || target >= out.size) continue
      val t = index.toDouble() / sampleRate
      val envelope = when {
        index < fade -> index.toDouble() / fade
        index > length - fade -> (length - index).toDouble() / fade
        else -> 1.0
      }
      val phase = 2.0 * PI * frequency * t
      val raw = if (square) {
        if (sin(phase) >= 0) 1.0 else -1.0
      } else {
        sin(phase)
      }
      out[target] += raw * amplitude * envelope
    }
  }
}
