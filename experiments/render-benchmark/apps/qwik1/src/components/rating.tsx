import { component$ } from "@builder.io/qwik";

const MAX_STARS = 5;

interface RatingProps {
  rating: number;
  reviews: number;
}

export const Rating = component$<RatingProps>(({ rating, reviews }) => {
  const stars = Array.from({ length: MAX_STARS }, (_, index) => index < rating);

  return (
    <div class="rating" aria-label={`${rating} out of ${MAX_STARS}`}>
      {stars.map((isOn, index) => (
        <span key={index} class={isOn ? "star on" : "star"}></span>
      ))}
      <span>({reviews})</span>
    </div>
  );
});
