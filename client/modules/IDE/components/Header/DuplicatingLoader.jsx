import React from 'react';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

const styles = `
  .duplicating-loader {
    position: fixed;
    inset: 0;
    z-index: 9999;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1rem;
    background: rgba(255, 255, 255, 0.8);
    font-size: 1.5rem;
  }
  .duplicating-loader__spinner {
    width: 3rem;
    height: 3rem;
    border: 0.4rem solid #ccc;
    border-top-color: #ed225d;
    border-radius: 50%;
    animation: duplicating-loader-spin 1s linear infinite;
  }
  @keyframes duplicating-loader-spin {
    to { transform: rotate(360deg); }
  }
  @media (prefers-reduced-motion: reduce) {
    .duplicating-loader__spinner { animation: none; }
  }
`;

const DuplicatingLoader = () => {
  const { t } = useTranslation();
  const isDuplicating = useSelector((state) => state.project?.isDuplicating);

  return (
    <div role="status" aria-live="polite">
      {isDuplicating && (
        <div className="duplicating-loader">
          <style>{styles}</style>
          <div className="duplicating-loader__spinner" aria-hidden="true" />
          <span>
            {t('Nav.File.Duplicating', {
              defaultValue: 'Duplicating sketch…'
            })}
          </span>
        </div>
      )}
    </div>
  );
};

export default DuplicatingLoader;
