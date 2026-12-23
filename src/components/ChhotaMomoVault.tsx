import { useEffect } from 'react';
import { LockOpen, X } from 'lucide-react';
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
            Secret Archive &bull; 4-Tap Access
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
              Haath phaila ke, wo face bana ke khud ko chhota momo bolna. Plus
              baaki saari goofy clips aur bonus photos yaha chhupa k rakhi h.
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
              src={MEDIA_SLOTS.vaultBlooperReel.src}
              portraitReel
              loopMuted
              caption="Smriti Van wale din ki full nautanki. Bilkul bacchi ban gayi thi, par cute toh hamesha hi h 😭"
            />
          </div>

          <PlaceholderSlot
            slotKey="vaultGoofyFaceOne"
            kind="image"
            label={MEDIA_SLOTS.vaultGoofyFaceOne.label}
            src={MEDIA_SLOTS.vaultGoofyFaceOne.src}
            aspectRatio="4 / 5"
            objectPosition="center 22%"
            caption="Midori wale hi din ki ek aur, thodi less normal."
          />

          <PlaceholderSlot
            slotKey="vaultGoofyFaceTwo"
            kind="image"
            label={MEDIA_SLOTS.vaultGoofyFaceTwo.label}
            src={MEDIA_SLOTS.vaultGoofyFaceTwo.src}
            aspectRatio="4 / 5"
            objectPosition="center 22%"
            caption="Smriti Van m ekdam chhoti bacchi lag rhi thi tu (GT kids hall deserved)."
          />

          <div className="momo-vault-grid__wide">
            <PlaceholderSlot
              slotKey="vaultHiKids"
              kind="image"
              label={MEDIA_SLOTS.vaultHiKids.label}
              src={MEDIA_SLOTS.vaultHiKids.src}
              aspectRatio="3 / 4"
              objectPosition="center 25%"
              caption='Mere ghar side tezz baarish, bike p ghummi ghummi aur beech road p dance 🤌🤌 phir baarish ruki toh future kids k liye seedha video: "hi kids this is your parents".'
            />
          </div>

          <div className="momo-vault-grid__wide">
            <PlaceholderSlot
              slotKey="vaultDoggoSong"
              kind="audio"
              label={MEDIA_SLOTS.vaultDoggoSong.label}
              caption="Jo cute ajeeb se gaane tu apne dogs ke liye banati h."
            />
          </div>
        </div>

        <div className="momo-vault-footer">
          <span
            className="font-handwritten"
            style={{ fontSize: '1.35rem', color: 'var(--accent-rose)' }}
          >
            P.S. sach batau toh teri ye wali side sabse zyada pasand h.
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
