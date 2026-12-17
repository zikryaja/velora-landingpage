type RoomAmenity = { id: string; en: string };

const essentials: RoomAmenity[] = [
  { id: 'Tempat tidur dengan linen premium', en: 'Bed with premium linen' },
  { id: 'Handuk mandi dan handuk wajah', en: 'Bath and face towels' },
  { id: 'Sandal kamar', en: 'Room slippers' },
  { id: 'Perlengkapan mandi', en: 'Bath amenities' },
  { id: 'Wi-Fi dan televisi pintar', en: 'Wi-Fi and smart TV' },
  { id: 'Pembuat kopi dan teh', en: 'Coffee and tea maker' },
];

const bySlug: Record<string, RoomAmenity[]> = {
  'deluxe-king': essentials,
  'premier-twin-queen': [
    ...essentials,
    { id: 'Jubah mandi untuk setiap tamu', en: 'Bathrobe for each guest' },
    { id: 'Mesin kopi kapsul', en: 'Capsule coffee machine' },
    { id: 'Meja kerja dan area duduk', en: 'Desk and seating area' },
  ],
  'ocean-suite': [
    ...essentials,
    { id: 'Jubah mandi untuk setiap tamu', en: 'Bathrobe for each guest' },
    { id: 'Mesin kopi kapsul', en: 'Capsule coffee machine' },
    { id: 'Area duduk terpisah', en: 'Separate lounge area' },
    { id: 'Bathtub dan perlengkapan mandi premium', en: 'Bathtub and premium bath amenities' },
    { id: 'Minibar pilihan', en: 'Selected minibar' },
    { id: 'Teras pribadi', en: 'Private terrace' },
  ],
};

export function roomAmenities(slug: string, english: boolean): string[] {
  return (bySlug[slug] ?? []).map(item => english ? item.en : item.id);
}
