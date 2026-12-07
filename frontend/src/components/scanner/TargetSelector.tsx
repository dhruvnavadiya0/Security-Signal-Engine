import React, { useState, useRef } from 'react';
import { apiClient } from '../../api/client';

export type TargetMode = 'PROJECT' | 'WEBSITE';

export interface SelectedTarget {
  mode: TargetMode;
  target: string;
  projectName?: string;
  displayPath?: string;
  isReady: boolean;
  statusText?: string;
  fileCount?: number;
}

interface TargetSelectorProps {
  selectedTarget: SelectedTarget;
  onChangeTarget: (target: SelectedTarget) => void;
  disabled?: boolean;
}

export const TargetSelector: React.FC<TargetSelectorProps> = ({
  selectedTarget,
  onChangeTarget,
  disabled = false,
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [manualPath, setManualPath] = useState('');
  const [isVerifyingPath, setIsVerifyingPath] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleTabChange = (mode: TargetMode) => {
    if (disabled) return;
    setUploadError(null);
    if (mode === 'WEBSITE') {
      onChangeTarget({
        mode: 'WEBSITE',
        target: selectedTarget.mode === 'WEBSITE' && selectedTarget.target ? selectedTarget.target : 'http://localhost:5000',
        displayPath: selectedTarget.mode === 'WEBSITE' ? selectedTarget.target : 'http://localhost:5000',
        isReady: true,
        statusText: 'READY',
      });
    } else {
      onChangeTarget({
        mode: 'PROJECT',
        target: selectedTarget.mode === 'PROJECT' && selectedTarget.target ? selectedTarget.target : '',
        projectName: selectedTarget.projectName || '',
        displayPath: selectedTarget.displayPath || '',
        isReady: Boolean(selectedTarget.target),
        statusText: selectedTarget.target ? 'READY' : 'SELECT PROJECT',
      });
    }
  };

  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const url = e.target.value.trim();
    const isValid = /^https?:\/\/.+/i.test(url);
    onChangeTarget({
      mode: 'WEBSITE',
      target: url,
      displayPath: url,
      isReady: isValid,
      statusText: isValid ? 'READY' : 'INVALID URL FORMAT',
    });
  };

  const handleFileUpload = async (file: File) => {
    setIsUploading(true);
    setUploadError(null);
    try {
      const res = await apiClient.uploadWorkspace(file);
      onChangeTarget({
        mode: 'PROJECT',
        target: res.target_path,
        projectName: res.project_name,
        displayPath: res.target_path,
        isReady: true,
        statusText: 'READY',
        fileCount: res.file_count,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to upload project';
      setUploadError(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (disabled || isUploading) return;
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      handleFileUpload(file);
    }
  };

  const handleVerifyManualPath = async (pathToVerify: string) => {
    const raw = pathToVerify.trim();
    if (!raw) return;
    setIsVerifyingPath(true);
    setUploadError(null);
    try {
      const res = await apiClient.verifyServerPath(raw);
      onChangeTarget({
        mode: 'PROJECT',
        target: res.target_path,
        projectName: res.project_name,
        displayPath: res.target_path,
        isReady: true,
        statusText: 'READY',
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Path verification failed';
      setUploadError(msg);
    } finally {
      setIsVerifyingPath(false);
    }
  };

  return (
    <div className="border border-[rgba(255,255,255,0.145)] bg-[#0a0a0a] p-4 sm:p-6 mb-6">
      {/* Target Tabs */}
      <div className="flex border-b border-[rgba(255,255,255,0.145)] mb-6">
        <button
          type="button"
          onClick={() => handleTabChange('PROJECT')}
          disabled={disabled}
          className={`px-5 py-2.5 text-xs font-mono uppercase tracking-wider border-b-2 transition-colors rounded-none ${
            selectedTarget.mode === 'PROJECT'
              ? 'border-[#52a8ff] text-[#FFFFFF] bg-[rgba(82,168,255,0.05)]'
              : 'border-transparent text-[#999999] hover:text-[#FFFFFF]'
          }`}
        >
          [ PROJECT ]
        </button>
        <button
          type="button"
          onClick={() => handleTabChange('WEBSITE')}
          disabled={disabled}
          className={`px-5 py-2.5 text-xs font-mono uppercase tracking-wider border-b-2 transition-colors rounded-none ${
            selectedTarget.mode === 'WEBSITE'
              ? 'border-[#52a8ff] text-[#FFFFFF] bg-[rgba(82,168,255,0.05)]'
              : 'border-transparent text-[#999999] hover:text-[#FFFFFF]'
          }`}
        >
          [ WEBSITE ]
        </button>
      </div>

      {/* Mode Content */}
      {selectedTarget.mode === 'PROJECT' ? (
        <div className="space-y-4">
          {/* Drop Zone */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className={`border border-dashed p-8 text-center transition-colors ${
              disabled ? 'opacity-50 pointer-events-none' : ''
            } ${
              uploadError
                ? 'border-[#ededed] bg-[rgba(255,255,255,0.02)]'
                : selectedTarget.isReady
                ? 'border-[rgba(255,255,255,0.3)] bg-[rgba(255,255,255,0.02)]'
                : 'border-[rgba(255,255,255,0.145)] hover:border-[rgba(255,255,255,0.4)]'
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              accept=".zip"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFileUpload(e.target.files[0]);
                }
              }}
            />

            <div className="text-sm font-mono tracking-wider uppercase text-[#E7E7E7] mb-2">
              {isUploading ? 'UPLOADING ARCHIVE...' : 'DROP PROJECT HERE'}
            </div>
            <div className="text-xs text-[#999999] font-mono mb-4">
              Upload a .zip project archive into the controlled workspace, or select a file
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                disabled={disabled || isUploading}
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 text-xs font-mono uppercase tracking-wider bg-[#FFFFFF] text-[#000000] hover:bg-[#E7E7E7] transition-colors rounded-none font-semibold cursor-pointer"
              >
                [ SELECT PROJECT ARCHIVE ]
              </button>
            </div>
          </div>

          {/* Quick Local Server Path Option */}
          <div className="border border-[rgba(255,255,255,0.145)] p-4 bg-[#000000]">
            <div className="text-xs font-mono text-[#999999] uppercase mb-2">
              Or target existing server-side directory:
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                placeholder="e.g. test_vulnerable_app or C:\path\to\repo"
                value={manualPath}
                onChange={(e) => setManualPath(e.target.value)}
                disabled={disabled || isVerifyingPath}
                className="flex-1 bg-[#0a0a0a] border border-[rgba(255,255,255,0.145)] px-3 py-2 text-xs font-mono text-[#FFFFFF] focus:outline-none focus:border-[#52a8ff]"
              />
              <button
                type="button"
                disabled={disabled || isVerifyingPath || !manualPath.trim()}
                onClick={() => handleVerifyManualPath(manualPath)}
                className="px-4 py-2 text-xs font-mono uppercase tracking-wider border border-[rgba(255,255,255,0.2)] text-[#FFFFFF] hover:border-[#FFFFFF] transition-colors rounded-none cursor-pointer"
              >
                {isVerifyingPath ? 'VERIFYING...' : 'VERIFY & SET'}
              </button>
              <button
                type="button"
                disabled={disabled || isVerifyingPath}
                onClick={() => handleVerifyManualPath('test_vulnerable_app')}
                className="px-3 py-2 text-xs font-mono uppercase tracking-wider border border-[#52a8ff] text-[#52a8ff] hover:bg-[rgba(82,168,255,0.1)] transition-colors rounded-none cursor-pointer"
                title="Load built-in test vulnerable app"
              >
                LOAD DEMO APP
              </button>
            </div>
          </div>

          {/* Upload Error display */}
          {uploadError && (
            <div className="p-3 border border-[#ededed] bg-[rgba(255,255,255,0.02)] text-xs font-mono text-[#ededed]">
              {uploadError}
            </div>
          )}

          {/* Selected Project Display */}
          {selectedTarget.isReady && (
            <div className="border border-[rgba(255,255,255,0.145)] bg-[#000000] p-4 font-mono text-xs space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(255,255,255,0.08)] pb-2">
                <span className="text-[#999999] uppercase tracking-wider">PROJECT</span>
                <span className="text-[#FFFFFF] font-medium">{selectedTarget.projectName || 'workspace'}</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(255,255,255,0.08)] pb-2">
                <span className="text-[#999999] uppercase tracking-wider">PATH</span>
                <span className="text-[#52a8ff] break-all">{selectedTarget.target}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#999999] uppercase tracking-wider">STATUS</span>
                <span className="text-[#62c073] font-semibold">{selectedTarget.statusText || 'READY'}</span>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* WEBSITE MODE */
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-mono text-[#999999] uppercase tracking-wider mb-2">
              TARGET URL
            </label>
            <input
              type="url"
              placeholder="https://example.com"
              value={selectedTarget.target}
              onChange={handleUrlChange}
              disabled={disabled}
              className="w-full bg-[#000000] border border-[rgba(255,255,255,0.145)] px-3 py-2.5 text-xs font-mono text-[#FFFFFF] focus:outline-none focus:border-[#52a8ff]"
            />
            <div className="text-[11px] font-mono text-[#999999] mt-2">
              Enter target web application endpoint. The backend will perform passive checks and active security tests.
            </div>
          </div>

          <div className="border border-[rgba(255,255,255,0.145)] bg-[#000000] p-4 font-mono text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[#999999] uppercase tracking-wider">TARGET TYPE</span>
              <span className="text-[#FFFFFF] font-medium">WEBSITE</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#999999] uppercase tracking-wider">STATUS</span>
              <span className={selectedTarget.isReady ? 'text-[#62c073]' : 'text-[#999999]'}>
                {selectedTarget.isReady ? 'READY' : 'ENTER URL'}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
