// Shown until the corporate page document in Sanity has this block, and for any missing field.
// The content migration script (scripts/page-content.mts) uploads the same texts and photos.
import fourthImage from "../assets/corporate/offers/imageFourDesk.webp";
import fourthImageMobile from "../assets/corporate/offers/imageFourMob.webp";
import firstImage from "../assets/corporate/offers/imageOneDesk.webp";
import firstImageMobile from "../assets/corporate/offers/imageOneMob.webp";
import thirdImage from "../assets/corporate/offers/imageThreeDesk.webp";
import thirdImageMobile from "../assets/corporate/offers/imageThreeMob.webp";
import secondImage from "../assets/corporate/offers/imageTwoDesk.webp";
import secondImageMobile from "../assets/corporate/offers/imageTwoMob.webp";

export const offersFallback = {
  title: "Що ми пропонуємо?",
  first: {
    title: "Корпоративні тури та тимбілдинги",
    image: firstImage,
    imageMobile: firstImageMobile,
  },
  second: {
    title: "Участь у виставках та конференціях",
    image: secondImage,
    imageMobile: secondImageMobile,
  },
  third: {
    title: "Організація ділових подорожей",
    image: thirdImage,
    imageMobile: thirdImageMobile,
  },
  fourth: {
    title: "Індивідуальний підхід",
    image: fourthImage,
    imageMobile: fourthImageMobile,
  },
};
