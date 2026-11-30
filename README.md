# Тэнгэр Трайвэл вэб сайт

Аяллын жагсаалт (Supabase), «AI туслах» чат (OpenAI), админ хэсэгтэй вэб сайт.
Зөвхөн Python-ий стандарт сан ашигладаг: нэмэлт сан суулгах шаардлагагүй.

## Өөрийн компьютер дээр ажиллуулах

1. `.env.example` файлыг хуулж `.env` гэж нэрлээд утгуудаа бөглөнө.
2. Терминалд: `python3 server.py`
3. Хөтчөөр: http://localhost:3000 (админ: http://localhost:3000/admin)

## Интернетэд байршуулах (deploy)

- Эхлүүлэх команд: `Procfile` дотор бий (`web: python server.py`).
- Сервер `PORT` хувьсагчийг автоматаар уншина.
- `.env` файл GitHub руу ордоггүй. Тиймээс платформын **Environment variables** хэсэгт дараах утгуудыг нэмнэ:
  - `SUPABASE_URL`
  - `SUPABASE_ANON_KEY`: `sb_publishable_...` түлхүүр
  - `SUPABASE_SECRET_KEY`: `sb_secret_...` түлхүүр
  - `OPENAI_API_KEY`
  - `CHIMEGE_TOKEN`: яриаг текст болгох Chimege API токен

Чатны микрофон HTTPS эсвэл `localhost` дээр ажиллана. Бичлэгийг манай сервер зөвхөн Chimege рүү хөрвүүлэх хүсэлтээр дамжуулна; серверт файл болгон хадгалахгүй.

## Анх удаа тохируулах

1. Supabase → SQL Editor дээр `supabase_trips.sql`, `supabase_admins.sql` файлуудыг ажиллуулна.
2. Дараа нь `supabase_grants.sql` файлыг ажиллуулж, хүснэгтийн API эрхийг тохируулна. Хүснэгтүүд аль хэдийн үүссэн бол энэ файлыг дангаар нь ажиллуулахад хангалттай.
3. Админ нэмэх: `python3 create_admin.py`
