// Shown until the about page document in Sanity has this block, and for any missing field.
// The content migration script (scripts/page-content.mts) uploads the same texts and photos.
import secondImage from "../assets/mockedPhoto/airplane.webp";
import firstImage from "../assets/mockedPhoto/sea.webp";

export const missionFallback = {
  title: "Нові горизонти",
  text: "Приєднуйтесь до нас, і разом ми відкриємо світ цікавих подорожей!",
  first: {
    text: "Ми віримо, що подорожі – це не просто переміщення з точки А до точки Б, а можливість відкрити нові горизонти, пізнати інші культури та знайти нових друзів. Тому ми намагаємося забезпечити найвищу якість обслуговування, комфорт та безпеку під час кожного туру.",
    image: firstImage,
  },
  second: {
    text: "Наша мета – зробити ваш відпочинок максимально приємним і безтурботним. Завдяки індивідуальному підходу до кожного клієнта, ми готові врахувати всі ваші побажання та запропонувати саме те, що ви шукаєте.",
    image: secondImage,
  },
};
