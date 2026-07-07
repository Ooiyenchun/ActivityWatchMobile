package expo.modules.usagestats

import android.app.AppOpsManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Process
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class UsageStatsModule : Module() {
  private val context: Context
    get() = requireNotNull(appContext.reactContext)

  override fun definition() = ModuleDefinition {
    Name("UsageStats")

    Function("isPermissionGranted") {
      val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
      @Suppress("DEPRECATION")
      val mode = appOps.checkOpNoThrow(
        AppOpsManager.OPSTR_GET_USAGE_STATS,
        Process.myUid(),
        context.packageName
      )
      mode == AppOpsManager.MODE_ALLOWED
    }

    Function("openUsageAccessSettings") {
      val intent = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(intent)
    }

    Function("queryEvents") { beginTime: Double, endTime: Double ->
      val usm = context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
      val usageEvents = usm.queryEvents(beginTime.toLong(), endTime.toLong())
      val result = mutableListOf<Map<String, Any>>()
      val event = UsageEvents.Event()
      while (usageEvents.hasNextEvent()) {
        usageEvents.getNextEvent(event)
        when (event.eventType) {
          UsageEvents.Event.ACTIVITY_RESUMED,
          UsageEvents.Event.ACTIVITY_PAUSED,
          UsageEvents.Event.SCREEN_INTERACTIVE,
          UsageEvents.Event.SCREEN_NON_INTERACTIVE,
          UsageEvents.Event.DEVICE_SHUTDOWN -> {
            result.add(
              mapOf(
                "packageName" to (event.packageName ?: ""),
                "className" to (event.className ?: ""),
                "timestamp" to event.timeStamp.toDouble(),
                "eventType" to event.eventType
              )
            )
          }
        }
      }
      result
    }

    Function("getAppLabels") { packageNames: List<String> ->
      val pm = context.packageManager
      val labels = mutableMapOf<String, String>()
      for (pkg in packageNames) {
        labels[pkg] = try {
          pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0)).toString()
        } catch (e: PackageManager.NameNotFoundException) {
          pkg
        }
      }
      labels
    }
  }
}
