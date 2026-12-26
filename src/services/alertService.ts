import { SensorReading } from '../types/sensor';
import { SystemAlert } from '../types/alert';

export function evaluateAlerts(reading: SensorReading, effectivePh?: number): SystemAlert[] {
  const alerts: SystemAlert[] = [];
  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  // 1. Soil Moisture Checks
  if (reading.soilMoisture < 35) {
    alerts.push({
      id: 'alert-moist-crit-low',
      title: 'Low Soil Moisture Detected',
      message: `Soil moisture dropped to ${reading.soilMoisture}%. Root zone is in danger of water deficit.`,
      severity: 'Critical',
      category: 'Moisture',
      timestamp: now,
      read: false,
      metric: `${reading.soilMoisture}%`,
      actionRequired: 'Initiate irrigation cycle promptly.',
    });
  } else if (reading.soilMoisture < 50) {
    alerts.push({
      id: 'alert-moist-warn-low',
      title: 'Moderate Moisture Depletion',
      message: `Soil moisture is currently at ${reading.soilMoisture}%, approaching lower optimal boundary.`,
      severity: 'Warning',
      category: 'Moisture',
      timestamp: now,
      read: false,
      metric: `${reading.soilMoisture}%`,
      actionRequired: 'Prepare irrigation within next 12 hours.',
    });
  } else if (reading.soilMoisture > 85) {
    alerts.push({
      id: 'alert-moist-high',
      title: 'High Soil Moisture & Waterlogging Risk',
      message: `Moisture level at ${reading.soilMoisture}% indicates possible excess watering or saturated soil.`,
      severity: 'Warning',
      category: 'Moisture',
      timestamp: now,
      read: false,
      metric: `${reading.soilMoisture}%`,
      actionRequired: 'Halt irrigation and inspect field drainage.',
    });
  } else {
    alerts.push({
      id: 'alert-moist-healthy',
      title: 'Soil Moisture Within Optimal Range',
      message: `Soil moisture is balanced at ${reading.soilMoisture}%, supporting healthy nutrient uptake.`,
      severity: 'Healthy',
      category: 'Moisture',
      timestamp: now,
      read: false,
      metric: `${reading.soilMoisture}%`,
    });
  }

  // 2. Temperature Checks (only when temperature reading is available)
  if (reading.temperature !== null) {
    if (reading.temperature > 34) {
      alerts.push({
        id: 'alert-temp-crit-high',
        title: 'Extreme Heat Stress Detected',
        message: `Measured temperature reached ${reading.temperature}°C. Risk of heat stress and rapid moisture loss.`,
        severity: 'Critical',
        category: 'Temperature',
        timestamp: now,
        read: false,
        metric: `${reading.temperature}°C`,
        actionRequired: 'Provide shade or micro-cooling if needed.',
      });
    } else if (reading.temperature > 30) {
      alerts.push({
        id: 'alert-temp-warn-high',
        title: 'Temperature Above Recommended Range',
        message: `Measured temperature is elevated at ${reading.temperature}°C. Cool-season crops may experience stress.`,
        severity: 'Warning',
        category: 'Temperature',
        timestamp: now,
        read: false,
        metric: `${reading.temperature}°C`,
        actionRequired: 'Monitor soil moisture depletion closely.',
      });
    } else if (reading.temperature < 14) {
      alerts.push({
        id: 'alert-temp-low',
        title: 'Low Soil/Ambient Temperature',
        message: `Temperature is low at ${reading.temperature}°C, slowing warm-season crop root activity.`,
        severity: 'Info',
        category: 'Temperature',
        timestamp: now,
        read: false,
        metric: `${reading.temperature}°C`,
      });
    }
  }

  // 3. pH Checks (using measured or manually entered pH)
  const phVal = reading.ph ?? effectivePh;
  if (phVal !== undefined && phVal !== null) {
    if (phVal < 5.5) {
      alerts.push({
        id: 'alert-ph-acidic',
        title: 'Acidic Soil pH',
        message: `Soil pH (${phVal.toFixed(2)}) is strongly acidic. Phosphorus and calcium availability may be suppressed.`,
        severity: 'Warning',
        category: 'pH',
        timestamp: now,
        read: false,
        metric: `pH ${phVal.toFixed(2)}`,
        actionRequired: 'Consider agricultural lime (CaCO3) application.',
      });
    } else if (phVal > 8.0) {
      alerts.push({
        id: 'alert-ph-alkaline',
        title: 'Alkaline Soil pH',
        message: `Soil pH (${phVal.toFixed(2)}) is alkaline. Micronutrient availability (iron, zinc) may drop.`,
        severity: 'Warning',
        category: 'pH',
        timestamp: now,
        read: false,
        metric: `pH ${phVal.toFixed(2)}`,
        actionRequired: 'Incorporate organic matter or elemental sulfur.',
      });
    }
  }

  // 4. Humidity Checks (only when available)
  if (reading.humidity !== null && reading.humidity > 85) {
    alerts.push({
      id: 'alert-hum-high',
      title: 'High Humidity Detected',
      message: `Relative humidity at ${reading.humidity}%. Monitor foliage for fungal disease risk.`,
      severity: 'Info',
      category: 'Hardware',
      timestamp: now,
      read: false,
      metric: `${reading.humidity}%`,
      actionRequired: 'Ensure adequate air circulation.',
    });
  }

  return alerts;
}
