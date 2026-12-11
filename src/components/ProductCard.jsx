import { useState } from 'react'
import { usePriceMode } from '../context/PriceModeContext'
import { useCart } from '../context/CartContext'
import { getBasePrice, getVarianteAffichee, isProductAvailable, getAvailableVariants, getPricePerUnitLabel, getDisplayName, parseWeightToKg, parseWeightUnit, getDiscountPercent, isDestockage } from '../lib/pricing'
import CroppableImage from './CroppableImage'
import { urlProduit } from '../lib/adresses'
import { MENTION_MINEURS } from './MentionAlcool'
import { useSiteSettings } from '../hooks/useSiteSettings'
import { texteRupture } from '../lib/fetes'

// prioritaire : carte visible dès l'ouverture (première rangée) → photo chargée sans attendre.
export default function ProductCard({ product, supplierLogo, prioritaire = false }) {
  const { isPickup, getPickupPrice, discountPercent } = usePriceMode()
  const { addItem } = useCart()
  const [justAdded, setJustAdded] = useState(false)
  const { settings } = useSiteSettings()

  const hasVariants = product.variantes && product.variantes.length > 0
  const availableVariants = hasVariants ? getAvailableVariants(product, isPickup) : []

  // Produit sans variantes, indisponible dans ce mode : on ne l'affiche pas.
  if (!hasVariants && !isProductAvailable(product, isPickup)) return null
  // Produit avec variantes, mais aucune disponible dans ce mode : idem.
  if (hasVariants && availableVariants.length === 0) return null

  const defaultVariant = hasVariants ? getVarianteAffichee(product, isPickup) : null
  const referencePrice = defaultVariant ? defaultVariant.prix_livraison : product.prix_livraison
  const displayWeight = defaultVariant ? defaultVariant.poids : product.poids
  const variantWeightKg = defaultVariant ? parseWeightToKg(defaultVariant.poids) : null
  const variantUnit = defaultVariant ? parseWeightUnit(defaultVariant.poids) : null
  const remisePercent = getDiscountPercent(product)
  const promoActive = remisePercent > 0
  const destockage = isDestockage(product)
  const basePrice = getBasePrice(product, referencePrice)
  const pickupPrice = getPickupPrice(basePrice)
  const displayName = getDisplayName(product, isPickup)
  const tags = product.tags
    ? product.tags.split(',').map((t) => t.trim()).filter(Boolean)
    : []

  const handleAddToCart = () => {
    addItem(product, 1, defaultVariant, displayName)
    setJustAdded(true)
    setTimeout(() => setJustAdded(false), 1200)
  }

  return (
    <div
      className={`group relative border border-ink/15 bg-paper flex flex-col ${
        product.en_rupture ? 'opacity-60' : ''
      }`}
    >
      <a href={urlProduit(product)} className="relative aspect-square bg-stone flex items-center justify-center overflow-hidden">
        {product.photo_url ? (
          <CroppableImage
            src={product.photo_url}
            alt={product.nom}
            loading={prioritaire ? 'eager' : 'lazy'}
            zoom={product.photo_zoom ?? 1}
            posX={product.photo_pos_x ?? 50}
            posY={product.photo_pos_y ?? 50}
          />
        ) : (
          <span className="font-tag text-xs uppercase tracking-wide text-muted">
            Photo produit
          </span>
        )}

        {product.en_rupture && (
          <div className="absolute inset-0 bg-ink/70 flex items-center justify-center">
            <span className="font-tag text-paper text-xs uppercase font-semibold tracking-wide border border-paper/60 px-3 py-1.5 text-center mx-2">
              {texteRupture(product, settings)}
            </span>
          </div>
        )}

        {promoActive && !product.en_rupture && (
          <div className="absolute left-2 top-2 bg-ink text-paper font-tag font-bold text-xs px-2 py-1">
            {destockage ? 'DÉSTOCKAGE' : 'PROMO'} -{Math.round(remisePercent)}%
          </div>
        )}

        {!product.en_rupture && isPickup && discountPercent > 0 && (
          <div
            className="absolute -right-2 top-3 rotate-[8deg] bg-rust text-paper font-tag font-bold text-xs px-3 py-1 shadow-sm"
            style={{ clipPath: 'polygon(6% 0, 100% 0, 94% 100%, 0 100%)' }}
          >
            -{discountPercent}% drive
          </div>
        )}
      </a>

      <div className="p-3 flex flex-col grow">
        <a href={urlProduit(product)}>
          <h3 className="font-body font-semibold text-sm leading-snug mb-1.5 hover:underline">
            {displayName}
          </h3>
        </a>
        <p className="font-tag text-[11px] text-muted mb-1.5">{displayWeight}</p>

        {tags.length > 0 && (
          <div className="flex gap-1 mb-2 flex-wrap">
            {tags.map((tag) => (
              <span
                key={tag}
                className="font-tag text-[10px] border border-ink/25 text-muted px-1.5 py-0.5"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        <div className="mt-auto">
          {product.alcool && (
            <p className="font-tag text-[10px] leading-tight text-rust mb-1">{MENTION_MINEURS}</p>
          )}
          <p className="font-tag text-[10px] text-muted mb-0.5 text-right">
            {/* Conditionnement au poids illisible : pas de prix au kg plutôt qu'un prix faux. */}
            {defaultVariant && variantWeightKg === null
              ? null
              : getPricePerUnitLabel(product, basePrice, variantWeightKg, variantUnit)}
          </p>

          <div className="flex items-end justify-between gap-2 mb-3">
            {supplierLogo?.logo_url ? (
              <div
                className={`relative w-9 h-9 shrink-0 overflow-hidden ${
                  supplierLogo.fond_blanc ? 'bg-white p-0.5' : ''
                }`}
              >
                <CroppableImage
                  src={supplierLogo.logo_url}
                  alt={supplierLogo.nom}
                  zoom={supplierLogo.logo_zoom ?? 1}
                  posX={supplierLogo.logo_pos_x ?? 50}
                  posY={supplierLogo.logo_pos_y ?? 50}
                  fit="contain"
                />
              </div>
            ) : (
              <span />
            )}

            <div className="flex items-baseline justify-end gap-2 flex-wrap">
              {promoActive && (
                <span className="font-tag text-[11px] text-muted line-through">
                  {referencePrice.toFixed(2)} €
                </span>
              )}
              {isPickup && discountPercent > 0 ? (
                <>
                  <span className="font-tag text-[11px] text-muted line-through">
                    {basePrice.toFixed(2)} €
                  </span>
                  <span
                    className={`font-display text-2xl leading-none ${promoActive ? 'text-rust' : 'text-forest'}`}
                  >
                    {pickupPrice.toFixed(2)} €
                  </span>
                </>
              ) : (
                <span
                  className={`font-display text-2xl leading-none ${
                    promoActive ? 'text-rust' : isPickup ? 'text-forest' : 'text-ink'
                  }`}
                >
                  {basePrice.toFixed(2)} €
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          onClick={handleAddToCart}
          disabled={product.en_rupture}
          className={`w-full font-tag text-xs font-semibold uppercase tracking-wide py-2 transition-colors disabled:bg-muted disabled:cursor-not-allowed ${
            justAdded ? 'bg-forest text-paper' : 'bg-ink text-paper hover:bg-forest'
          }`}
        >
          {product.en_rupture ? 'Indisponible' : justAdded ? 'Ajouté ✓' : 'Ajouter au panier'}
        </button>
      </div>
    </div>
  )
}
