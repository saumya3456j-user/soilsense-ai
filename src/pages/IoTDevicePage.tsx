import React from 'react';
import { DeviceTelemetry } from '../components/iot/DeviceTelemetry';
import { ArchitectureDiagram } from '../components/iot/ArchitectureDiagram';
import { ESP32CodeViewer } from '../components/iot/ESP32CodeViewer';
import { Cpu, Wifi, Radio, Code2, Layers } from 'lucide-react';

export const IoTDevicePage: React.FC = () => {
  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          IoT Hardware Node & ESP32 Integration
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Microcontroller architecture, physical sensor health, and firmware telemetry interface
        </p>
      </div>

      {/* Real-time Hardware Telemetry Diagnostic */}
      <DeviceTelemetry />

      {/* Interactive System Architecture Diagram */}
      <ArchitectureDiagram />

      {/* Arduino Firmware & Pinout Viewer */}
      <ESP32CodeViewer />
    </div>
  );
};
