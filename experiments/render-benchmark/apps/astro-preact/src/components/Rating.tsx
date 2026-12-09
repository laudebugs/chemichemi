const STAR_COUNT = 5;

interface Props {
  rating: number;
  reviews: number;
}

export default function Rating({ rating, reviews }: Props) {
  const stars = Array.from({ length: STAR_COUNT }, (_, index) => index < rating);
  return (
    <div class="rating" aria-label={`${rating} out of 5`}>
      {stars.map((isOn) => (
        <span class={isOn ? 'star on' : 'star'} />
      ))}
      <span>({reviews})</span>
    </div>
  );
}
