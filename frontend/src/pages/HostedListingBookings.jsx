import { useParams } from 'react-router-dom';

export default function HostedListingBookings() {
  const { listingId } = useParams();

  return (
    <div>
      <h1>Bookings for listing {listingId}</h1>
    </div>
  );
}

