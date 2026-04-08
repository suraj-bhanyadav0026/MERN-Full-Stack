import React from 'react';

const LogTimeline = ({ logs }) => {
  if (!logs || logs.length === 0) {
    return (
      <div className="log-timeline text-muted text-center py-8">
        No logs yet...
      </div>
    );
  }

  return (
    <div className="log-timeline">
      {logs.map((log, index) => (
        <div key={index} className="log-entry">
          <span className="log-time">
            {new Date(log.timestamp).toLocaleTimeString()}
          </span>
          <span className="log-level">{log.level.toUpperCase()}</span>
          <span className="flex-1 ml-4 whitespace-pre-wrap">{log.message}</span>
        </div>
      ))}
    </div>
  );
};

export default LogTimeline;

