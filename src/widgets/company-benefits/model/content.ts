// Shown until the home page document in Sanity has this block, and for any missing field.
// The content migration script (scripts/page-content.mts) uploads the same texts and photos.
import image from "../assets/home/benefits/imageFirst.webp";
import cardImage from "../assets/home/benefits/imageSecond.webp";
import imageWide from "../assets/home/benefits/imageThird.webp";

export const benefitsFallback = {
  title: "Чому обирають нас",
  text: "Обираючи нас, ви обираєте якісний сервіс, комфорт та незабутні враження!",
  image,
  stats: [
    { value: "14+", label: "Років в туризмі" },
    { value: "170+", label: "Нових міст" },
    { value: "700+", label: "Виконаних турів" },
  ],
  card: {
    title: "Експертність у туризмі",
    text: "Наші досвідчені фахівці розробляють унікальні маршрути, враховуючи всі ваші побажання та інтереси. Ми знаємо, як зробити вашу подорож незабутньою!",
    image: cardImage,
  },
  imageWide,
};
