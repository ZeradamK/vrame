import React from 'react';

interface LeftPanelProps {
  children?: React.ReactNode;
}

const LeftPanel: React.FC<LeftPanelProps> = ({ children }) => {
  return (
    <aside className="panel panel-left">
      <div className="panel-header">Tools</div>
      <div className="panel-content">{children}</div>
    </aside>
  );
};

export default LeftPanel;


