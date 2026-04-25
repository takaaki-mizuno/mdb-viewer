import React from 'react';
import './WelcomeScreen.css';

function WelcomeScreen({ onOpenFile }) {
  return (
    <div className="welcome-screen">
      <div className="welcome-icon">
        <svg
          width="64"
          height="64"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#007acc"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
        </svg>
      </div>
      <h1 className="welcome-title">MDB Viewer</h1>
      <p className="welcome-description">
        Microsoft Access データベースファイル (.mdb / .accdb) を開いて、テーブルの内容を閲覧できます。
      </p>
      <button className="welcome-button" onClick={onOpenFile}>
        ファイルを開く
      </button>
    </div>
  );
}

export default WelcomeScreen;
