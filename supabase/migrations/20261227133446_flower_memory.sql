-- La nota que alguien le pone a la flor de una meta cumplida. La foto no sale del teléfono.
alter table paths add column memory text not null default '' check (char_length(memory) <= 500);
