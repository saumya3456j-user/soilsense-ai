import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { useSensor } from '../../context/SensorContext';
import {
  Cpu,
  Wifi,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  RefreshCw,
  Globe,
  Terminal,
  Layers,
  PowerOff
} from 'lucide-react';
import { Badge } from '../common/Badge';

interface ESP32ConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ESP32ConnectModal: React.FC<ESP32ConnectModalProps> = ({ isOpen, onClose }) => {
  const {
    esp32ConnectionState,
    esp32Endpoint,
    esp32ErrorMessage,
    connectESP32,
    disconnectESP32,
    setDataSourceMode
  } = useSensor();

  const [inputUrl, setInputUrl] = useState<string>(esp32Endpoint || 'http://10.91.178.8/sensors');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  useEffect(() => {
    if (esp32Endpoint) {
      setInputUrl(esp32Endpoint);
    }
  }, [esp32Endpoint]);

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFeedbackMessage(null);

    const result = await connectESP32(inputUrl);
    setIsSubmitting(false);
    setFeedbackMessage(result.message);
  };

  const handleDisconnect = () => {
    disconnectESP32();
    setFeedbackMessage('Disconnected from ESP32. Reverted to Manual Entry mode.');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="ESP32 Hardware Connection Manager"
      subtitle="Pair your physical ESP32 microcontroller with SoilSense AI"
      maxWidth="xl"
    >
      <div className="space-y-5">

        {/* Current Connection Status Box */}
        <div className={`p-4 rounded-2xl border flex items-start gap-3.5 ${esp32ConnectionState === 'connected'
          ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
          : esp32ConnectionState === 'connecting'
            ? 'bg-sky-50/80 border-sky-200 text-sky-950'
            : esp32ConnectionState === 'error'
              ? 'bg-rose-50/80 border-rose-200 text-rose-950'
              : 'bg-slate-50 border-slate-200 text-slate-800'
          }`}>
          <div className="p-2.5 rounded-xl bg-white shadow-2xs shrink-0 mt-0.5">
            {esp32ConnectionState === 'connected' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            ) : esp32ConnectionState === 'connecting' ? (
              <RefreshCw className="w-5 h-5 text-sky-600 animate-spin" />
            ) : esp32ConnectionState === 'error' ? (
              <AlertCircle className="w-5 h-5 text-rose-600" />
            ) : (
              <Cpu className="w-5 h-5 text-slate-400" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold">
                {esp32ConnectionState === 'connected' && 'ESP32 Node: ONLINE'}
                {esp32ConnectionState === 'connecting' && 'Attempting Handshake...'}
                {esp32ConnectionState === 'reconnecting' && 'Connection Lost: Reconnecting...'}
                {esp32ConnectionState === 'error' && 'ESP32 Node: OFFLINE (Unreachable)'}
                {esp32ConnectionState === 'disconnected' && 'ESP32 Node: OFFLINE (Standby)'}
              </h4>
              <Badge
                variant={
                  esp32ConnectionState === 'connected'
                    ? 'success'
                    : esp32ConnectionState === 'connecting'
                      ? 'info'
                      : esp32ConnectionState === 'reconnecting'
                        ? 'warning'
                        : esp32ConnectionState === 'error'
                          ? 'danger'
                          : 'neutral'
                }
                size="sm"
                dot
              >
                {esp32ConnectionState.toUpperCase()}
              </Badge>
            </div>

            <p className="text-xs mt-1 leading-relaxed opacity-90">
              {esp32ConnectionState === 'connected' && `Receiving real-time telemetry stream from ${inputUrl} (stored in SQLite & broadcast over WebSocket).`}
              {esp32ConnectionState === 'connecting' && `Pinging ${inputUrl} to establish HTTP/WebSocket session...`}
              {esp32ConnectionState === 'reconnecting' && (esp32ErrorMessage || `Connection interrupted. Retrying ${inputUrl} automatically...`)}
              {esp32ConnectionState === 'error' && (esp32ErrorMessage || 'Could not reach ESP32 at the specified endpoint.')}
              {esp32ConnectionState === 'disconnected' && 'No physical hardware is currently paired. The dashboard is using Manual Entry data.'}
            </p>
          </div>
        </div>

        {/* IP & Endpoint Configuration Form */}
        <form onSubmit={handleConnect} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              ESP32 HTTP Endpoint or Local IP:
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={inputUrl}
                onChange={(e) => setInputUrl(e.target.value)}
                placeholder="http://10.91.178.8/sensors"
                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-mono font-semibold text-slate-900 focus:outline-emerald-500 bg-slate-50/50"
                required
              />
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-xs font-bold shadow-xs transition-colors shrink-0 flex items-center gap-1.5"
              >
                {isSubmitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>{esp32ConnectionState === 'connected' ? 'Re-Connect' : 'Connect ESP32'}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Format: <code className="text-slate-600">http://&lt;esp32_ip&gt;/sensors</code> (or <code className="text-slate-600">/data</code>)
            </p>
          </div>

          {esp32ConnectionState === 'connected' && (
            <div className="pt-2">
              <button
                type="button"
                onClick={handleDisconnect}
                className="w-full py-2.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                <PowerOff className="w-4 h-4" />
                <span>Disconnect Hardware & Revert to Manual Mode</span>
              </button>
            </div>
          )}
        </form>

        {/* How to Connect Physical Hardware Guide */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
            <Terminal className="w-4 h-4 text-emerald-600" />
            <span>How to Connect Physical ESP32 Hardware:</span>
          </div>
          <ol className="text-xs text-slate-600 space-y-1 pl-4 list-decimal">
            <li>Connect the ESP32 to your PC and flash the sketch from the <strong>IoT Device</strong> tab.</li>
            <li>Ensure the ESP32 and this browser are connected to the <strong>same Wi-Fi network</strong>.</li>
            <li>Check the Arduino Serial Monitor for the line: <code className="font-mono text-emerald-700">[Wi-Fi] Device IP Address: 10.91.178.8</code>.</li>
            <li>Paste the IP above and click <strong>Connect ESP32</strong>.</li>
          </ol>
        </div>

        {/* Action Buttons */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setDataSourceMode('manual');
              onClose();
            }}
            className="text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            Switch to Manual Input Mode
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors"
          >
            Close
          </button>
        </div>

      </div>
    </Modal>
  );
};
