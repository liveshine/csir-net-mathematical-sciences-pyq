import React, { useEffect, useState } from 'react';

export const HD_ASSET_IDS = new Set([
  'CSIR-MS-2011-JUNE-FIG-Q003-STEM-01',
  'CSIR-MS-2011-JUNE-FIG-Q004-STEM-01',
  'CSIR-MS-2011-JUNE-FIG-Q004-STEM-02',
  'CSIR-MS-2011-JUNE-FIG-Q004-OPT-1',
  'CSIR-MS-2011-JUNE-FIG-Q004-OPT-2',
  'CSIR-MS-2011-JUNE-FIG-Q004-OPT-3',
  'CSIR-MS-2011-JUNE-FIG-Q004-OPT-4',
  'CSIR-MS-2011-JUNE-FIG-Q005-STEM-01',
  'CSIR-MS-2011-JUNE-FIG-Q007-STEM-01',
  'CSIR-MS-2011-JUNE-FIG-Q011-OPT-1',
  'CSIR-MS-2011-JUNE-FIG-Q011-OPT-2',
  'CSIR-MS-2011-JUNE-FIG-Q011-OPT-3',
  'CSIR-MS-2011-JUNE-FIG-Q011-OPT-4',
  'CSIR-MS-2011-JUNE-FIG-Q012-STEM-01',
  'CSIR-MS-2011-JUNE-FIG-Q017-STEM-01',
  'CSIR-MS-2011-JUNE-FIG-Q019-OPT-1',
  'CSIR-MS-2011-JUNE-FIG-Q019-OPT-2',
  'CSIR-MS-2011-JUNE-FIG-Q019-OPT-3',
  'CSIR-MS-2011-JUNE-FIG-Q019-OPT-4',
  'CSIR-MS-2011-JUNE-FIG-Q112-STEM-01',
]);

export function hasHdAsset(asset) {
  if (!asset || asset.asset_role === 'reference_table') return false;
  return HD_ASSET_IDS.has(asset.asset_id);
}

export default function VisualAsset({ asset, className = '' }) {
  const [showOriginal, setShowOriginal] = useState(false);

  useEffect(() => {
    setShowOriginal(false);
  }, [asset?.asset_id]);

  if (!asset) return null;

  const isHdAvailable = hasHdAsset(asset);
  const usingHd = isHdAvailable && !showOriginal;
  const src = usingHd
    ? `/assets-hd/${encodeURIComponent(asset.asset_id)}.svg`
    : `/assets/${encodeURIComponent(asset.filename)}`;

  const handleToggle = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setShowOriginal((prev) => !prev);
  };

  return (
    <figure className={`visual-asset ${usingHd ? 'is-hd' : 'is-original'} ${className}`.trim()}>
      <img
        src={src}
        alt={asset.purpose || asset.visual_region || 'Question figure'}
        loading="lazy"
      />
      <figcaption>
        <span>{asset.asset_role?.replaceAll('_', ' ') || 'Question figure'}</span>
        {isHdAvailable && (
          <span className="asset-hd-badge">
            {usingHd ? 'HD themed' : 'Original scan'}
          </span>
        )}
        {asset.human_verified === false && (
          <span className="asset-review">AI checked · human review pending</span>
        )}
        {isHdAvailable && (
          <button
            type="button"
            className="asset-toggle"
            onClick={handleToggle}
            aria-label={usingHd ? `View original scan for ${asset.asset_id}` : `View HD diagram for ${asset.asset_id}`}
          >
            {usingHd ? 'View original scan' : 'View HD diagram'}
          </button>
        )}
      </figcaption>
    </figure>
  );
}
