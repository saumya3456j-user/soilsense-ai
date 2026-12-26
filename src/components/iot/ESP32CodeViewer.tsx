import React, { useState } from 'react';
import { Copy, Check, Terminal, Code2, CircuitBoard } from 'lucide-react';
import { ARDUINO_ESP32_CODE, HARDWARE_PINOUTS } from '../../data/hardwareConfig';

export const ESP32CodeViewer: React.FC = () => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(ARDUINO_ESP32_CODE);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      
      {/* Hardware Pinout Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <CircuitBoard className="w-5 h-5 text-emerald-600" />
          <h4 className="text-base font-bold text-slate-900 tracking-tight">
            ESP32 Node Hardware Pin Connections
          </h4>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-bold uppercase tracking-wider">
                <th className="py-2.5 px-3">Pin</th>
                <th className="py-2.5 px-3">Sensor / Module</th>
                <th className="py-2.5 px-3">Signal Type</th>
                <th className="py-2.5 px-3">Operating Voltage</th>
                <th className="py-2.5 px-3">Function Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {HARDWARE_PINOUTS.map((p, idx) => (
                <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-2.5 px-3 font-mono font-bold text-emerald-700">{p.pin}</td>
                  <td className="py-2.5 px-3 text-slate-900 font-semibold">{p.sensor}</td>
                  <td className="py-2.5 px-3 text-slate-500">{p.type}</td>
                  <td className="py-2.5 px-3 text-slate-600 font-mono">{p.operatingVoltage}</td>
                  <td className="py-2.5 px-3 text-slate-600">{p.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Arduino Firmware Sketch Viewer */}
      <div className="bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 shadow-xl">
        <div className="flex items-center justify-between px-5 py-3.5 bg-slate-800/80 border-b border-slate-700">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-mono font-bold text-slate-200">
              SoilSense_ESP32_Node.ino (Arduino C++)
            </span>
          </div>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/90 hover:bg-emerald-600 text-white text-xs font-semibold transition-all shadow-xs"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Copied Code</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Firmware</span>
              </>
            )}
          </button>
        </div>

        <div className="p-4 max-h-96 overflow-y-auto font-mono text-xs text-slate-300 leading-relaxed bg-slate-950">
          <pre>
            <code>{ARDUINO_ESP32_CODE}</code>
          </pre>
        </div>
      </div>

    </div>
  );
};
