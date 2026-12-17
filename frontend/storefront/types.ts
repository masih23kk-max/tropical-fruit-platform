export type StorefrontState = {
  name: string;
  price: Record<string, number>;
  busy: Record<string, number>;
};

export type OrderStatus = { st?: string };

export type StorefrontProps = { slug?: string };

export const formatPrice = (value: number): string =>
  new Intl.NumberFormat("fa-IR").format(value) + " تومان";
