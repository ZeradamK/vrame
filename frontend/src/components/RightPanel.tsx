import React from 'react';

interface RightPanelProps {
  children?: React.ReactNode;
}

const RightPanel: React.FC<RightPanelProps> = ({ children }) => {
  return (
    <aside className="panel panel-right">
      <div className="panel-header">Settings</div>
      <div className="panel-content">{children}</div>
    </aside>
  );
};

export default RightPanel;


