import styles from "./Carousel.module.css";

// Next types CSS modules with an index signature; every name below is defined in the module.
const classOf = (name: string) => styles[name] ?? "";

/** Classes for Swiper carousels: put root on <Swiper>, slide on the default <SwiperSlide>. */
export const carouselClassNames = {
  /** Every site carousel: space for the arrows and the arrow styles. */
  root: classOf("carousel"),
  /** Adds the page side padding on phones (carousels of tour cards). */
  inset: classOf("inset"),
  /** The default slide size: a tour card. */
  slide: classOf("slide"),
};
