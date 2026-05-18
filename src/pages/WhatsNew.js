import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashNav from '../components/DashNav';
import { whatsNewAPI } from '../services/api';

const TYPE_PILL = {
  new: { label: 'NEW', cls: 'bg-[#06A561]/10 text-[#06A561]' },
  improved: { label: 'IMPROVED', cls: 'bg-[#FF7300]/10 text-[#FF7300]' },
  bugfix: { label: 'BUG FIX', cls: 'bg-[#EC4899]/10 text-[#EC4899]' },
};

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d
    .toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
    .toUpperCase();
}

export default function WhatsNew() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    whatsNewAPI
      .list()
      .then((res) => {
        if (alive && res.success) setEntries(res.entries || []);
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setLoading(false);
      });

    // Mark as read → clears the yellow dot. Notify DashNav so it updates
    // without a reload.
    whatsNewAPI
      .markSeen()
      .then(() => window.dispatchEvent(new Event('whatsnew:seen')))
      .catch(() => {});

    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#F5F4FF]">
      <DashNav />

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-20 py-10 sm:py-14">
        {/* Header */}
        <div className="max-w-[760px] mx-auto text-center mb-10 sm:mb-12">
          <h1 className="font-inter font-bold text-[28px] sm:text-[32px] text-[#0F172A]">
            What's New
          </h1>
          <p className="font-inter text-[14px] sm:text-[15px] text-[#6C737F] mt-3 leading-relaxed">
            We're continuously improving Reviewly based on feedback, bug
            reports, and how reviewees use the app. Here you'll find new
            features, important fixes, and improvements as Reviewly continues to
            grow. 💜
          </p>
        </div>

        {/* Entries */}
        <div className="max-w-[760px] mx-auto space-y-5 sm:space-y-6">
          {loading ? (
            <p className="font-inter text-[14px] text-[#6C737F] text-center">
              Loading…
            </p>
          ) : entries.length === 0 ? (
            <div className="bg-white rounded-[16px] border border-[#EDEAF6] px-6 py-12 text-center">
              <p className="font-inter text-[15px] text-[#6C737F]">
                No updates yet — check back soon. 💜
              </p>
            </div>
          ) : (
            entries.map((e) => {
              const pill = TYPE_PILL[e.type] || TYPE_PILL.new;
              return (
                <article
                  key={e._id}
                  className="bg-white rounded-[16px] border border-[#EDEAF6] shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-6 sm:p-7"
                >
                  {/* Date + pills row */}
                  <div className="flex items-center gap-3 flex-wrap mb-3">
                    <span className="font-inter text-[12px] font-medium tracking-wide text-[#6C737F]">
                      {formatDate(e.date)}
                    </span>
                    <span
                      className={`font-inter font-semibold text-[11px] leading-none px-2.5 py-1 rounded-full ${pill.cls}`}
                    >
                      {pill.label}
                    </span>
                    {e.feedbackTag && (
                      <span className="font-inter font-medium text-[11px] leading-none px-2.5 py-1 rounded-full bg-[#F2F4F7] text-[#6C737F]">
                        BASED ON USER FEEDBACK
                      </span>
                    )}
                  </div>

                  {/* Title */}
                  <h2 className="font-inter font-bold text-[18px] sm:text-[19px] text-[#0F172A] mb-2">
                    {e.title}
                  </h2>

                  {/* Description */}
                  <p className="font-inter text-[14px] sm:text-[15px] text-[#475467] leading-relaxed whitespace-pre-line">
                    {e.description}
                  </p>

                  {/* Image */}
                  {e.imageUrl && (
                    <div className="mt-5 rounded-[12px] bg-[#F7F6FC] border border-[#EDEAF6] p-3 sm:p-4">
                      <img
                        src={e.imageUrl}
                        alt={e.title}
                        className="w-full rounded-[8px]"
                        loading="lazy"
                      />
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>

        {/* Footer */}
        <p className="font-inter text-[14px] text-[#6C737F] text-center mt-12">
          Have suggestions or spot an issue? Let us know through the{' '}
          <Link
            to="/dashboard/help"
            className="text-[#6E43B9] font-medium underline underline-offset-2 hover:text-[#5C36A0]"
          >
            Help Center
          </Link>
          .
        </p>
      </main>
    </div>
  );
}
