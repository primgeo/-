import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Quote, ShieldCheck, Sparkles, Star } from 'lucide-react';
import { VERIFIED_CONSULTATION_REVIEWS } from '../data/catalogData';

const HIGHLIGHT_FILTERS = [
  'ทั้งหมด',
  'แม่นมาก',
  'ให้คำแนะนำดี',
  'ตอบชัดเจน',
  'คุยสนุก',
  'น่ารัก/สุภาพ',
  'ค่าครูคุ้มค่า',
] as const;

export const VerifiedReviewsShowcase: React.FC = () => {
  const [selectedTag, setSelectedTag] = useState<string>('ทั้งหมด');
  const [expanded, setExpanded] = useState(false);

  const filteredReviews = useMemo(() => {
    if (selectedTag === 'ทั้งหมด') return VERIFIED_CONSULTATION_REVIEWS;
    return VERIFIED_CONSULTATION_REVIEWS.filter((item) =>
      (item.highlights ?? []).includes(selectedTag),
    );
  }, [selectedTag]);

  const visibleReviews = expanded ? filteredReviews : filteredReviews.slice(0, 6);

  return (
    <div className="mt-8 rounded-2xl border border-[#D4C5F5] bg-gradient-to-br from-[#FAF6FE] via-white to-[#F0F9FB] p-5 shadow-xs sm:p-7">
      {/* Header Summary Bar */}
      <div className="flex flex-col gap-4 border-b border-[#E5DDF5] pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D28D9]">
            <ShieldCheck className="h-4 w-4 text-[#248999]" />
            <span>เสียงรีวิวจริงจากการดูดวงส่วนตัวกับอาจารย์วนีย์ณัท · สงวนชื่อและข้อมูลส่วนตัวของผู้รับคำปรึกษา</span>
          </div>
          <h3 className="mt-1.5 font-display text-xl font-bold text-[#1F1947] sm:text-2xl">
            ความประทับใจจากผู้รับคำปรึกษาดูดวงส่วนตัว (5 ดาวเต็ม)
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#554D80] sm:text-sm">
            คัดสรรคำขอบคุณและความรู้สึกจริงหลังรับคำทำนายและการโค้ชปรับมุมมองจากอาจารย์ เพื่อความเป็นส่วนตัวจึงไม่เปิดเผยชื่อจริงและภาพของผู้รีวิวค่ะ
          </p>
        </div>

        {/* 5.0 Score Summary Tile */}
        <div className="prism-dark-surface flex shrink-0 items-center gap-4 rounded-2xl border border-[#8FD4DD]/35 px-5 py-3.5 text-white shadow-sm">
          <div className="text-center">
            <p className="font-display text-3xl font-bold leading-none tabular-nums text-[#FCE8A6]">
              5.0
            </p>
            <p className="mt-1 text-[10px] text-white/80">คะแนนเฉลี่ย</p>
          </div>
          <div className="h-9 w-px bg-white/20" />
          <div>
            <div className="flex items-center gap-0.5" aria-label="คะแนนเฉลี่ย 5 ดาว">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star key={n} className="h-4 w-4 fill-[#F5C542] text-[#F5C542]" />
              ))}
            </div>
            <p className="mt-1 text-xs font-medium text-[#D8F3F6]">
              คัดสรร {VERIFIED_CONSULTATION_REVIEWS.length} รีวิวประทับใจ
            </p>
          </div>
        </div>
      </div>

      {/* Subtle Filter Bar by Positive Highlight */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {HIGHLIGHT_FILTERS.map((tag) => {
          const active = selectedTag === tag;
          return (
            <button
              key={tag}
              type="button"
              onClick={() => {
                setSelectedTag(tag);
                setExpanded(false);
              }}
              className={`h-8 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                active
                  ? 'border-[#4C1D95] bg-[#4C1D95] text-white'
                  : 'border-[#DDD4F4] bg-white text-[#4B4376] hover:border-[#2E98A6] hover:text-[#175561]'
              }`}
            >
              {tag}
            </button>
          );
        })}
      </div>

      {/* Anonymized Editorial 5-Star Cards Grid */}
      <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {visibleReviews.map((item, idx) => (
          <article
            key={item.id}
            className="flex flex-col justify-between rounded-2xl border border-[#E2DAF5] bg-white p-5 transition-shadow hover:shadow-sm"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    aria-hidden="true"
                    className="prism-dark-surface flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold tabular-nums text-[#FCE8A6]"
                  >
                    <Sparkles className="h-4 w-4 text-[#FCE8A6]" />
                  </div>
                  <div>
                    <p className="font-display text-xs font-bold text-[#1F1947]">
                      {item.authorName}
                    </p>
                    <p className="text-[11px] text-[#6A6094]">{item.readingType}</p>
                  </div>
                </div>

                <div className="flex items-center gap-0.5" aria-label="5 ดาว">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className="h-3.5 w-3.5 fill-[#F5C542] text-[#D99B00]"
                    />
                  ))}
                </div>
              </div>

              <div className="relative mt-3.5">
                <Quote
                  aria-hidden="true"
                  className="mb-1 h-4 w-4 text-[#C4B0EE]"
                />
                <p className="text-sm leading-relaxed text-[#2F285B]">
                  “{item.comment}”
                </p>
              </div>
            </div>

            {item.highlights && item.highlights.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5 border-t border-[#F0ECF9] pt-3">
                {item.highlights.map((hl) => (
                  <span
                    key={`${item.id}-${idx}-${hl}`}
                    className="rounded-md border border-[#E5DDF5] bg-[#FAF8FF] px-2 py-0.5 text-[11px] font-medium text-[#5B3E96]"
                  >
                    {hl}
                  </span>
                ))}
              </div>
            )}
          </article>
        ))}
      </div>

      {/* Expand / Collapse Button */}
      {filteredReviews.length > 6 && (
        <div className="mt-5 flex justify-center">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#CFC5EF] bg-white px-5 text-xs font-semibold text-[#3B1F6B] transition-colors hover:border-[#2E98A6] hover:bg-[#EFF9FB]"
          >
            {expanded ? (
              <>
                <ChevronUp className="h-4 w-4 text-[#248999]" />
                <span>ย่อรายการรีวิว</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4 text-[#248999]" />
                <span>ดูรีวิวเพิ่มเติมทั้งหมด ({filteredReviews.length} รีวิว)</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};
