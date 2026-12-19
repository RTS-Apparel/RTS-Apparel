import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ShoppingCart, Heart } from "lucide-react";
import { motion } from "framer-motion";
import { Category, Product } from "../../types";
import {
  calculateDiscountedPrice,
  formatPKR,
  getEffectiveDiscountPercent,
} from "../../lib/utils";
import { useDataStore } from "../../store/dataStore";
import { useCart } from "../../hooks/useCart";
import { useInView } from "../../hooks/useInView";
import { OptimizedImage } from "../common/OptimizedImage";
import {
  CUSTOMER_TRANSLATIONS,
  getCategoryName,
  getProductName,
} from "../../lib/i18n";
import { cardVariants } from "../../lib/animations";
import { slugify } from "../../lib/utils";

interface ProductCardProps {
  product: Product;
  category?: Category;
  index?: number;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  category,
  index = 0,
}) => {
  const language = useDataStore((s) => s.language);
  const wishlist = useDataStore((s) => s.wishlist);
  const toggleWishlist = useDataStore((s) => s.toggleWishlist);
  const { addItem } = useCart();
  const { ref, inView } = useInView();

  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });

  const t = CUSTOMER_TRANSLATIONS[language];
  const displayTitle = getProductName(product, language);
  const displayCat =
    product.category_name ||
    getCategoryName(category || product.categories, language);

  const discountPercent = getEffectiveDiscountPercent(
    product,
    category || product.categories
  );
  const finalPrice =
    product.discounted_price && product.discount_percent === discountPercent
      ? product.discounted_price
      : calculateDiscountedPrice(product.price, discountPercent);
  const isWished = wishlist.includes(product.id);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addItem(
      product.id,
      product.sizes[0] || "L",
      product.colors[0] || "Classic",
      1
    );
  };

  const handleToggleWish = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product.id);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = ((centerY - y) / centerY) * 4;
    const rotateY = ((x - centerX) / centerX) * 4;
    setTilt({ rotateX, rotateY });
  };

  const handleMouseLeave = () => {
    setTilt({ rotateX: 0, rotateY: 0 });
  };

  return (
    <motion.div
      ref={ref}
      custom={index}
      variants={cardVariants}
      initial="initial"
      whileInView="animate"
      whileHover="hover"
      viewport={{ once: true, amount: 0.15 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        perspective: 1000,
        rotateX: tilt.rotateX,
        rotateY: tilt.rotateY,
        transformStyle: "preserve-3d",
      }}
      className="h-full"
    >
      <Link
        to={`/product/${slugify(product.name_en)}`}
        className="group h-full rounded-xl bg-[#FFFFFF] border border-[#E0E0E0] hover:border-[#E63946] transition-all duration-300 flex flex-col overflow-hidden shadow-xs hover:shadow-md"
      >
        {/* Product image area using OptimizedImage and useInView */}
        <div className="relative aspect-[4/5] sm:aspect-auto sm:h-[220px] overflow-hidden bg-[#1A1A1A]">
          {inView ? (
            <OptimizedImage
              src={`${product.images[0]}?w=400&q=70&fm=webp&fit=crop`}
              alt={product.name_en || displayTitle}
              priority={false}
              style={{ height: "100%" }}
              className="group-hover:scale-[1.06] transition-transform duration-500"
            />
          ) : (
            <div className="h-full w-full bg-[#1A1A1A]" />
          )}

          {/* Discount & New badges */}
          <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
            {discountPercent > 0 && (
              <span
                style={{ transform: "rotate(-3deg)" }}
                className="inline-block rounded bg-[#E63946] text-[#FFFFFF] text-[11px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 shadow-sm"
              >
                -{discountPercent}%
              </span>
            )}
            {product.is_new && (
              <span className="inline-block rounded bg-[#1A1A1A] text-[#FFFFFF] text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 shadow-sm">
                NEW
              </span>
            )}
          </div>

          {/* Wishlist Heart */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.15 }}
            whileTap={{ scale: 0.9 }}
            onClick={handleToggleWish}
            aria-label={t.wishlist}
            className="absolute top-3 right-3 z-10 p-2 rounded-full bg-[#FFFFFF] border border-[#E0E0E0] hover:border-[#E63946] transition-colors shadow-xs"
          >
            <Heart
              className={`w-4 h-4 ${
                isWished ? "fill-[#E63946] text-[#E63946]" : "text-[#CCCCCC]"
              }`}
            />
          </motion.button>
        </div>

        <div className="p-2.5 sm:p-5 flex-1 flex flex-col justify-between space-y-2.5 sm:space-y-3 bg-[#FFFFFF]">
          <div>
            {displayCat && (
              <p className="text-[11px] font-mono uppercase tracking-widest text-[#E63946] font-semibold mb-1">
                {displayCat}
              </p>
            )}
            <h3 className="font-serif-display text-sm sm:text-base font-semibold text-[#1A1A1A] group-hover:text-[#E63946] transition-colors line-clamp-2 min-h-[2.5rem] sm:min-h-0">
              {displayTitle}
            </h3>
          </div>

          <div className="space-y-3">
            <div className="pt-2 border-t border-[#E0E0E0] flex flex-col gap-2">
              <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1 font-mono tabular-nums">
                <span className="text-xs sm:text-sm font-bold text-[#E63946] whitespace-nowrap">
                  {formatPKR(finalPrice)}
                </span>
                {discountPercent > 0 && (
                  <span className="whitespace-nowrap text-xs text-[#999999] line-through">
                    {formatPKR(product.price)}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#666666] leading-relaxed break-words">
                {product.sizes.join(" · ")}
              </span>
            </div>

            <button
              type="button"
              onClick={handleQuickAdd}
              className="w-full min-h-11 rounded-[6px] bg-[#1A1A1A] hover:bg-[#E63946] text-[#FFFFFF] py-2.5 px-2 sm:px-3 flex items-center justify-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-semibold transition-colors duration-200"
              title={t.addToCart}
            >
              <ShoppingCart size={16} className="text-[#FFFFFF]" />
              <span>{t.addToCart}</span>
            </button>
          </div>
        </div>
      </Link>
    </motion.div>
  );
};

export default ProductCard;
