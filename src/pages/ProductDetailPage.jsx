import { useEffect, useState } from 'react'
import { useProduct } from '../hooks/useProduct'
import { useSuppliers } from '../hooks/useSuppliers'
import { usePriceMode } from '../context/PriceModeContext'
import { useCart } from '../context/CartContext'
import CroppableImage from '../components/CroppableImage'
import ProductCard from '../components/ProductCard'
import { getCookingIcon, COOKING_MODES } from '../components/CookingIcon'
import { splitCuissonEtapes } from '../lib/cuisson'
import { getSupplierLogo } from '../lib/suppliers'
import Header from '../components/Header'
import Footer from '../components/Footer'
import Breadcrumb from '../components/Breadcrumb'
import { urlProduit, urlRayon } from '../lib/adresses'
import { aller } from '../lib/navigation'
import { useSeo, nomLisible, resume } from '../lib/seo'
import { getBasePrice, getVarianteAffichee, isProductAvailable, getAvailableVariants, getPricePerUnitLabel, getDisplayName, parseWeightToKg, parseWeightUnit, getDiscountPercent, isDestockage } from '../lib/pricing'
import MentionAlcool from '../components/MentionAlcool'
import { useSiteSettings } from '../hooks/useSiteSettings'
import { texteRupture } from '../lib/fetes'

export default function ProductDetailPage({ id }) {
  const { product, related, associatedProducts, supplierLogo, loading, error } = useProduct(id)
  const { suppliers } = useSuppliers()
  const { isPickup, getPickupPrice, discountPercent, setMode } = usePriceMode()
  const { addItem } = useCart()
  const [quantity, setQuantity] = useState(1)
  const [activeTab, setActiveTab] = useState('description')
  const [justAdded, setJustAdded] = useState(false)
  const [selectedVariantId, setSelectedVariantId] = useState(null)
  const { settings } = useSiteSettings()
  // 2e photo (17/11/2026) : affichée en cliquant sur la petite flèche de la photo (ou en glissant le doigt).
  const [photoVue, setPhotoVue] = useState({ id: null, n: 0 })
  const [departDoigt, setDepartDoigt] = useState(null)

  // Ce que Google affiche pour cette fiche, et adresse officielle (avec le nom à jour du produit).
  const adresse = product ? urlProduit(product) : null
  const nomPage = product ? nomLisible(product.nom) : ''
  useSeo(
    product
      ? {
          titre: nomPage,
          description:
            resume(product.description) ||
            `${nomPage} surgelé${product.poids ? `, ${product.poids}` : ''} : livraison autour de Landerneau ou drive au dépôt de Plouédern (Finistère).`,
          chemin: adresse,
          indexer: product.actif !== false,
        }
      : { titre: loading ? 'Chargement' : 'Produit introuvable', indexer: false }
  )
  useEffect(() => {
    if (adresse && window.location.pathname !== adresse) aller(adresse, { remplacer: true })
  }, [adresse])

  if (loading) {
    return (
      <div>
        <Header activeCategory={null} />
        <div className="p-8 font-body text-sm text-muted">Chargement…</div>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div>
        <Header activeCategory={null} />
        <div className="p-8 font-body text-sm text-rust">
          Produit introuvable.{' '}
          <a href="/" className="underline">
            Retour au catalogue
          </a>
        </div>
      </div>
    )
  }

  const deuxPhotos = !!(product.photo_url && product.photo2_url)
  const photoN = deuxPhotos && photoVue.id === product.id ? photoVue.n : 0
  const voirPhoto = (n) => setPhotoVue({ id: product.id, n })
  const hasVariants = product.variantes && product.variantes.length > 0
  const availableVariants = hasVariants ? getAvailableVariants(product, isPickup) : []
  const productAvailableNoVariants = !hasVariants && isProductAvailable(product, isPickup)
  const isAvailableInMode = hasVariants ? availableVariants.length > 0 : productAvailableNoVariants

  const selectedVariant = hasVariants
    ? availableVariants.find((v) => v.id === selectedVariantId) || getVarianteAffichee(product, isPickup)
    : null
  const referencePrice = selectedVariant ? selectedVariant.prix_livraison : product.prix_livraison
  const displayWeight = selectedVariant ? selectedVariant.poids : product.poids
  // Le poids du conditionnement choisi (s'il y en a un) doit servir de base
  // au calcul du prix au kg — sinon ça reste calé sur le poids du produit
  // de base, faux dès qu'on change de taille.
  const variantWeightKg = selectedVariant ? parseWeightToKg(selectedVariant.poids) : null
  const variantUnit = selectedVariant ? parseWeightUnit(selectedVariant.poids) : null
  const promoPercent = getDiscountPercent(product)
  const promoActive = promoPercent > 0
  const destockage = isDestockage(product)
  const basePrice = getBasePrice(product, referencePrice)
  // Conditionnement au poids illisible ("1.2" sans unité) : pas de prix au kg plutôt qu'un prix faux.
  const prixAuKg =
    selectedVariant && variantWeightKg === null
      ? null
      : getPricePerUnitLabel(product, basePrice, variantWeightKg, variantUnit)
  const pickupPrice = getPickupPrice(basePrice)
  const displayPrice = isPickup ? pickupPrice : basePrice
  const displayName = getDisplayName(product, isPickup)
  const tags = product.tags
    ? product.tags.split(',').map((t) => t.trim()).filter(Boolean)
    : []
  const cookingModes = COOKING_MODES.map((mode) => ({
    ...mode,
    temps: product[`temps_${mode.key}`],
  })).filter((mode) => mode.temps)

  return (
    <div className="min-h-screen bg-stone">
      <Header activeCategory={product.categorie} />
      <div className="max-w-5xl mx-auto px-5 py-6">
        <Breadcrumb
          items={[
            { label: 'Accueil', href: '/' },
            ...(product.categorie
              ? [{ label: product.categorie, href: urlRayon(product.categorie) }]
              : []),
            ...(product.sous_categorie
              ? [
                  {
                    label: product.sous_categorie,
                    href: urlRayon(product.categorie, product.sous_categorie),
                  },
                ]
              : []),
            { label: displayName },
          ]}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-4">
          <div
            className="relative bg-paper border border-ink/15 overflow-hidden aspect-square"
            onTouchStart={deuxPhotos ? (e) => setDepartDoigt(e.touches[0].clientX) : undefined}
            onTouchEnd={
              deuxPhotos
                ? (e) => {
                    const ecart = e.changedTouches[0].clientX - (departDoigt ?? e.changedTouches[0].clientX)
                    if (Math.abs(ecart) > 40) voirPhoto(ecart < 0 ? 1 : 0)
                    setDepartDoigt(null)
                  }
                : undefined
            }
          >
            {product.photo_url ? (
              <>
                <div className={`absolute inset-0 transition-opacity duration-300 ${photoN === 0 ? 'opacity-100' : 'opacity-0'}`}>
                  <CroppableImage
                    src={product.photo_url}
                    alt={product.nom}
                    loading="eager"
                    zoom={product.photo_zoom ?? 1}
                    posX={product.photo_pos_x ?? 50}
                    posY={product.photo_pos_y ?? 50}
                  />
                </div>
                {deuxPhotos && (
                  <div className={`absolute inset-0 transition-opacity duration-300 ${photoN === 1 ? 'opacity-100' : 'opacity-0'}`}>
                    <CroppableImage
                      src={product.photo2_url}
                      alt={`${product.nom}, autre vue`}
                      zoom={product.photo2_zoom ?? 1}
                      posX={product.photo2_pos_x ?? 50}
                      posY={product.photo2_pos_y ?? 50}
                    />
                  </div>
                )}
              </>
            ) : (
              <span className="absolute inset-0 flex items-center justify-center font-tag text-xs uppercase text-muted">
                Photo produit
              </span>
            )}

            {product.en_rupture && (
              <div className="absolute inset-0 bg-ink/70 flex items-center justify-center">
                <span className="font-tag text-paper text-sm uppercase font-semibold tracking-wide border border-paper/60 px-4 py-2">
                  {texteRupture(product, settings)}
                </span>
              </div>
            )}

            {deuxPhotos && (
              <>
                <button
                  type="button"
                  onClick={() => voirPhoto(photoN === 0 ? 1 : 0)}
                  aria-label={photoN === 0 ? 'Voir la deuxième photo' : 'Revenir à la première photo'}
                  className={`absolute top-1/2 -translate-y-1/2 ${photoN === 0 ? 'right-2' : 'left-2'} w-9 h-9 flex items-center justify-center bg-paper/90 border border-ink/20 text-ink text-lg leading-none hover:bg-paper hover:border-ink shadow-sm`}
                >
                  {photoN === 0 ? '›' : '‹'}
                </button>
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
                  {[0, 1].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => voirPhoto(n)}
                      aria-label={`Photo ${n + 1}`}
                      className={`w-2 h-2 border border-paper ${photoN === n ? 'bg-paper' : 'bg-ink/40'}`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="flex flex-col h-full">
            <div className="flex items-start justify-between gap-3 mb-1">
              <h1 className="font-display text-4xl text-ink leading-tight">
                {displayName}
              </h1>
              {supplierLogo?.logo_url && (
                <div
                  className={`relative w-20 h-20 shrink-0 overflow-hidden ${
                    supplierLogo.fond_blanc ? 'bg-white p-1' : ''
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
              )}
            </div>
            {product.poids && !hasVariants && (
              <p className="font-tag text-sm text-muted mt-1 mb-3">
                {displayWeight}
                {product.poids_variable && ' (poids selon arrivage)'}
              </p>
            )}

            {tags.length > 0 && (
              <div className="flex gap-1.5 mb-4 flex-wrap">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="font-tag text-[11px] border border-ink/25 text-muted px-2 py-1"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {hasVariants && availableVariants.length > 0 && (
              <div className="mb-4">
                <p className="font-tag text-xs uppercase text-muted mb-2">Conditionnement</p>
                <div className="flex gap-2 flex-wrap">
                  {availableVariants.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`font-tag text-xs uppercase font-semibold px-3 py-2 border ${
                        selectedVariant?.id === v.id
                          ? 'border-ink bg-ink text-paper'
                          : 'border-ink/30 text-ink hover:border-ink'
                      }`}
                    >
                      {v.poids} — {v.prix_livraison.toFixed(2)} €
                    </button>
                  ))}
                </div>
              </div>
            )}

            {!isAvailableInMode ? (
              <div className="border-y border-ink/15 py-4 mb-4">
                <p className="font-body text-sm text-ink mb-2">
                  Ce produit n'est disponible qu'en {isPickup ? 'livraison' : 'drive'}
                  {hasVariants && ' dans le conditionnement que tu recherches'}.
                </p>
                <button
                  onClick={() => setMode(isPickup ? 'livraison' : 'retrait')}
                  className="font-tag text-xs uppercase font-semibold text-forest underline"
                >
                  Voir en mode {isPickup ? 'livraison' : 'drive'}
                </button>
              </div>
            ) : (
              <div className="border-y border-ink/15 py-4 mb-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    {prixAuKg && <p className="font-tag text-xs text-muted mb-1">{prixAuKg}</p>}
                    <div className="flex items-baseline gap-3 flex-wrap">
                      {promoActive && (
                        <span className="font-tag text-sm text-muted line-through">
                          {referencePrice.toFixed(2)} €
                        </span>
                      )}
                      {isPickup && discountPercent > 0 && (
                        <span className="font-tag text-sm text-muted line-through">
                          {basePrice.toFixed(2)} €
                        </span>
                      )}
                      <span
                        className={`font-display text-4xl ${
                          promoActive ? 'text-rust' : 'text-ink'
                        }`}
                      >
                        {displayPrice.toFixed(2)} €
                      </span>
                      {promoActive && (
                        <span className="font-tag text-xs uppercase font-semibold text-paper bg-ink px-2 py-1">
                          {destockage ? 'Déstockage' : 'Promo'} -{Math.round(promoPercent)}%
                        </span>
                      )}
                      {promoActive && !destockage && product.promo_fin && (
                        <span className="font-tag text-xs text-muted">
                          jusqu'au {product.promo_fin.split('-').reverse().join('/')}
                        </span>
                      )}
                      {isPickup && discountPercent > 0 && (
                        <span className="font-tag text-xs uppercase font-semibold text-forest">
                          Drive -{discountPercent}%
                        </span>
                      )}
                    </div>
                  </div>
                  {cookingModes.length > 0 && (
                    <div className="flex flex-wrap justify-start md:justify-end gap-x-4 gap-y-3">
                      {cookingModes.map((mode) => {
                        const Icon = getCookingIcon(mode.key)
                        return (
                          <div key={mode.key} className="flex items-center gap-2">
                            <Icon className="w-9 h-9 text-rust shrink-0" />
                            <div className="leading-tight">
                              <p className="font-tag text-[10px] uppercase text-muted">
                                {mode.label}
                              </p>
                              {splitCuissonEtapes(mode.temps).map((ligne) => (
                                <p
                                  key={ligne}
                                  className="font-body text-sm text-ink whitespace-nowrap"
                                >
                                  {ligne}
                                </p>
                              ))}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {!product.en_rupture && isAvailableInMode ? (
              <>
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex items-center border border-ink/40">
                    <button
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="w-9 h-9 font-display text-lg hover:bg-stone"
                      aria-label="Diminuer la quantité"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min="1"
                      value={quantity}
                      onChange={(e) =>
                        setQuantity(Math.max(1, parseInt(e.target.value) || 1))
                      }
                      className="w-12 h-9 text-center font-body text-sm bg-transparent"
                    />
                    <button
                      onClick={() => setQuantity((q) => q + 1)}
                      className="w-9 h-9 font-display text-lg hover:bg-stone"
                      aria-label="Augmenter la quantité"
                    >
                      +
                    </button>
                  </div>

                  <button
                    onClick={() => {
                      addItem(product, quantity, selectedVariant, displayName)
                      setJustAdded(true)
                      setTimeout(() => setJustAdded(false), 1500)
                    }}
                    className={`flex-1 font-tag text-xs font-semibold uppercase tracking-wide py-2.5 transition-colors ${
                      justAdded
                        ? 'bg-forest text-paper'
                        : 'bg-ink text-paper hover:bg-forest'
                    }`}
                  >
                    {justAdded ? 'Ajouté au panier ✓' : 'Ajouter au panier'}
                  </button>
                </div>
                <span className="self-start inline-block font-tag text-[11px] uppercase font-semibold text-forest border border-forest px-2 py-1">
                  Disponible
                </span>
              </>
            ) : product.en_rupture ? (
              <span className="self-start inline-block font-tag text-[11px] uppercase font-semibold text-rust border border-rust px-2 py-1">
                {texteRupture(product, settings)}
              </span>
            ) : null}

            {product.alcool && <MentionAlcool />}

            {(product.necessite_decongelation || product.sans_decongelation) && (
              <div className="border-t border-ink/15 mt-4 pt-4 flex flex-col gap-1">
                {product.necessite_decongelation && (
                  <p className="font-body text-xs text-muted font-semibold">
                    ❄️ Décongélation préalable nécessaire
                    {product.temps_decongelation && ` — ${product.temps_decongelation}`}
                  </p>
                )}
                {product.sans_decongelation && (
                  <p className="font-body text-xs text-muted font-semibold">
                    ✓ Sans décongélation préalable
                    {product.note_sans_decongelation && ` — ${product.note_sans_decongelation}`}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {associatedProducts.length > 0 && (
          <div className="mt-8 pt-6 border-t border-ink/15">
            <p className="font-tag text-xs uppercase text-muted mb-3 text-center">
              {product.produit_associe_label || 'Idéal en accompagnement'}
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              {associatedProducts.map((assoc) => (
                <div
                  key={assoc.id}
                  className="flex items-center gap-3 bg-paper border border-ink/15 p-2 w-full sm:w-72"
                >
                  <a
                    href={urlProduit(assoc)}
                    className="relative w-24 h-24 shrink-0 bg-stone overflow-hidden"
                  >
                    {assoc.photo_url && (
                      <CroppableImage
                        src={assoc.photo_url}
                        alt={assoc.nom}
                        zoom={assoc.photo_zoom ?? 1}
                        posX={assoc.photo_pos_x ?? 50}
                        posY={assoc.photo_pos_y ?? 50}
                      />
                    )}
                  </a>
                  <a href={urlProduit(assoc)} className="flex-1 min-w-0">
                    <p className="font-body text-xs font-semibold leading-snug">
                      {getDisplayName(assoc, isPickup)}
                    </p>
                    <p className="font-display text-base text-ink">
                      {getBasePrice(assoc).toFixed(2)} €
                    </p>
                  </a>
                  <button
                    onClick={() => addItem(assoc, 1, null, getDisplayName(assoc, isPickup))}
                    className="font-tag text-[10px] uppercase font-semibold bg-ink text-paper px-2 py-1.5 hover:bg-forest shrink-0"
                  >
                    Ajouter
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-10 border border-ink/15 bg-paper">
          <div className="flex border-b border-ink/15">
            <button
              onClick={() => setActiveTab('description')}
              className={`font-tag text-xs uppercase font-semibold px-4 py-3 border-b-2 ${
                activeTab === 'description'
                  ? 'border-forest text-forest'
                  : 'border-transparent text-muted'
              }`}
            >
              Description
            </button>
            <button
              onClick={() => setActiveTab('ingredients')}
              className={`font-tag text-xs uppercase font-semibold px-4 py-3 border-b-2 ${
                activeTab === 'ingredients'
                  ? 'border-forest text-forest'
                  : 'border-transparent text-muted'
              }`}
            >
              Ingrédients
            </button>
          </div>
          <div className="p-5 font-body text-sm text-ink leading-relaxed">
            {activeTab === 'description' ? (
              product.description ? (
                <div dangerouslySetInnerHTML={{ __html: product.description }} />
              ) : (
                'Description à venir.'
              )
            ) : product.ingredients ? (
              <div dangerouslySetInnerHTML={{ __html: product.ingredients }} />
            ) : (
              'Ingrédients à venir.'
            )}
          </div>
        </div>

        {related.length > 0 && (
          <div className="mt-10">
            <h2 className="font-display text-2xl text-ink mb-4">
              Dans la même catégorie
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {related.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  supplierLogo={getSupplierLogo(suppliers, p.fournisseur)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
      <Footer />
    </div>
  )
}
