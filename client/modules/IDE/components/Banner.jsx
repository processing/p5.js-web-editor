import React from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import { Button, ButtonKinds } from '../../../common/Button';
import { CrossIcon } from '../../../common/icons';

/**
 * Banner displays a dismissible announcement bar with a link and a close icon.
 * It's typically used to highlight opportunities, but use and design can be flexible.
 *
 * This component is presentational only — visibility logic (open/close state) should be
 * controlled by the parent via the `onClose` handler.
 *
 * @param {Object} props
 * @param {function} props.onClose - Function called when the user clicks the close (✕) button
 * @returns {JSX.Element} The banner component with a call-to-action link and a close button
 *
 * @example
 * const [showBanner, setShowBanner] = useState(true);
 *
 * {showBanner && (
 *   <Banner onClose={() => setShowBanner(false)} />
 * )}
 */

const Banner = ({ onClose }) => {
  // URL can be updated depending on the opportunity or announcement.
  const bannerURL =
    'https://www.every.org/processing-foundation/f/processing-foundation' +
    '?utm_source=p5-website&utm_medium=banner&utm_campaign=press-play-2026';

  const { t } = useTranslation();

  return (
    <div className="banner">
      <div className="banner__text">
        <h2 className="banner__title">{t('Banner.Title')}</h2>
        <p className="banner__body">{t('Banner.Body')}</p>
      </div>
      <Button
        className="banner__cta"
        kind={ButtonKinds.SECONDARY}
        href={bannerURL}
      >
        {t('Banner.CTA')}
      </Button>
      <button
        className="banner-close-button"
        onClick={onClose}
        aria-label={t('Banner.Close', { defaultValue: 'Close' })}
      >
        <CrossIcon icon={{ default: '#000', hover: '#333' }} />
      </button>
    </div>
  );
};

Banner.propTypes = {
  onClose: PropTypes.func.isRequired
};

export default Banner;
