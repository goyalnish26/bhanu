import { useEffect } from 'react';
import { LockOpen, Sparkles, X } from 'lucide-react';
import { Vault } from '@lucasmarkes/hairline/react';
import { MEDIA_SLOTS } from '../config/mediaManifest';
import { useEditorial } from '../context/EditorialContext';
import PlaceholderSlot from './PlaceholderSlot';
import '../styles/acts45.css';

export default function ChhotaMomoVault() {
  const { isVaultOpen, setIsVaultOpen } = useEditorial();

  useEffect(() => {
    if (!isVaultOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsVaultOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isVaultOpen, setIsVaultOpen]);

  if (!isVaultOpen) {
    return null;
  }

  return (
    <div
      className="momo-vault-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          setIsVaultOpen(false);
        }
      }}
    >
      <div
        className="momo-vault-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="momo-vault-title"
        data-testid="chhota-momo-vault"
      >
        <div className="momo-vault-folio">
          <span className="momo-vault-folio__tag font-meta">
            <LockOpen size={12} aria-hidden="true" />
            Secret Archive &bull; 4-Tap Unlock
          </span>

          <button
            type="button"
            className="momo-vault-close"
            onClick={() => setIsVaultOpen(false)}
            aria-label="Close Chhota Momo Vault"
            data-testid="momo-vault-close"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="momo-vault-head editorial-split-head editorial-split-head--compact">
          <div>
            <h2 id="momo-vault-title" className="momo-vault-title font-editorial">
              The Chhota Momo Vault
            </h2>
            <p className="momo-vault-sub font-literary">
              Sticking your arms out, making that face, and calling yourself a
              small momo — plus all the goofy clips &amp; doggo songs:{' '}
              <strong>
                [PLACEHOLDER: Bloopers, Goofy Faces &amp; Doggo Song Clips]
              </strong>
              .
            </p>
          </div>
          <Vault
            play
            intensity={0.7}
            theme="light"
            label="Interactive Chhota Momo Vault dial"
            className="hairline-figure hairline-figure--compact"
          />
        </div>

        <div className="momo-vault-grid">
          <div className="momo-vault-grid__wide">
            <PlaceholderSlot
              slotKey="vaultBlooperReel"
              kind="video"
              label={MEDIA_SLOTS.vaultBlooperReel.label}
              aspectRatio="16 / 9"
              caption="Uncut bloopers, Chhota Momo arms-out impressions, and zero filter."
            />
          </div>

          <PlaceholderSlot
            slotKey="vaultGoofyFaceOne"
            kind="image"
            label={MEDIA_SLOTS.vaultGoofyFaceOne.label}
            aspectRatio="4 / 5"
            caption="Goofy face #01 — the classic Chhota Momo expression."
          />

          <PlaceholderSlot
            slotKey="vaultGoofyFaceTwo"
            kind="image"
            label={MEDIA_SLOTS.vaultGoofyFaceTwo.label}
            aspectRatio="4 / 5"
            caption="Goofy face #02 — extra-spicy chutney aftermath."
          />

          <div className="momo-vault-grid__wide">
            <PlaceholderSlot
              slotKey="vaultDoggoSong"
              kind="audio"
              label={MEDIA_SLOTS.vaultDoggoSong.label}
              caption="The cute, dumb little songs you make up for your dogs."
            />
          </div>
        </div>

        <div className="momo-vault-footer">
          <span
            className="font-handwritten"
            style={{ fontSize: '1.35rem', color: 'var(--accent-rose)' }}
          >
            <Sparkles
              size={14}
              style={{ verticalAlign: '-2px', marginRight: '0.35rem' }}
              aria-hidden="true"
            />
            P.S. Honestly my favorite side of you.
          </span>
          <button
            type="button"
            className="ed-btn"
            onClick={() => setIsVaultOpen(false)}
          >
            Seal the Vault
          </button>
        </div>
      </div>
    </div>
  );
}
