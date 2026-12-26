export type AlertSeverity = 'Critical' | 'Warning' | 'Info' | 'Healthy';

export interface SystemAlert {
  id: string;
  title: string;
  message: string;
  severity: AlertSeverity;
  category: 'Moisture' | 'Temperature' | 'pH' | 'Hardware' | 'Irrigation';
  timestamp: string;
  read: boolean;
  metric?: string;
  actionRequired?: string;
}
