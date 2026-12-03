import React from 'react';

export default function VisualAsset({ asset, className = '' }) {
  if (!asset) return null;
  const src = `/assets/${encodeURIComponent(asset.filename)}`;
  return (
    <figure className={`visual-asset ${className}`.trim()}>
      <img src={src} alt={asset.purpose || asset.visual_region || 'Question figure'} loading="lazy" />
      <figcaption>
        <span>{asset.asset_role?.replaceAll('_', ' ') || 'Question figure'}</span>
        {asset.human_verified === false && <span className="asset-review">AI checked · human review pending</span>}
      </figcaption>
    </figure>
  );
}
