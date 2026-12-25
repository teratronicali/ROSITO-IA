-- Tres decimales: media ración (0,125 kg) no se redondea al descontar o deshacer una comida.
alter table public.pets
  alter column food_stock_kg type numeric(8,3),
  alter column food_bag_kg type numeric(8,3),
  alter column food_low_threshold_kg type numeric(8,3);
