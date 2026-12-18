-- Exemplo de como cadastrar médicos recomendados (rode no SQL Editor do
-- Supabase). A lista é curada à mão; "sponsored" marca destaque pago e
-- aparece como PATROCINADO no app.
insert into public.recommended_doctors (name, specialty, crm, city, state, address, phone, whatsapp, instagram, insurances, bio, sponsored)
values
  ('Dra. Exemplo da Silva', 'obstetrics', '000000-SP', 'São Paulo', 'SP', 'Rua Exemplo, 100', '+55 11 0000-0000', '11900000000', '@exemplo', array['Unimed', 'Bradesco Saúde'], 'Obstetra com foco em parto humanizado.', false);

-- Para verificar o CRM de um médico que se cadastrou no app:
-- update public.profiles set doctor_verified = true where id = '<id do médico>';
