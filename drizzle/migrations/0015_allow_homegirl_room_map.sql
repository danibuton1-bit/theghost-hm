ALTER TABLE public.rooms DROP CONSTRAINT IF EXISTS rooms_map_check;
ALTER TABLE public.rooms ADD CONSTRAINT rooms_map_check CHECK (map IN ('rumah','rumahsakit','kuburan','hotel','petak','homegirl'));
CREATE OR REPLACE FUNCTION public.update_room_mode(p_id uuid, p_kode text, p_code text, p_map text, p_team_mode text, p_bots boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_code text := upper(trim(p_code));
BEGIN
 IF NOT public.me_ok(p_id, p_kode) THEN RAISE EXCEPTION 'Kartu ID tidak valid'; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.players WHERE room_code = v_code AND profile_id = p_id) THEN RAISE EXCEPTION 'Bukan anggota squad'; END IF;
 IF p_map IS NULL OR p_map NOT IN ('rumah','rumahsakit','kuburan','hotel','petak','homegirl') THEN RAISE EXCEPTION 'Map tidak valid'; END IF;
 IF p_team_mode IS NULL OR p_team_mode NOT IN ('solo','duo','squad') THEN RAISE EXCEPTION 'Mode tim tidak valid'; END IF;
 UPDATE public.rooms SET map=p_map, team_mode=p_team_mode, bots=coalesce(p_bots,true) WHERE code=v_code;
END;
$$;