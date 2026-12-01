// Where accounts live. Both values are public by design: the project address and its publishable key.
// `live` stays false until the database tables exist and Google sign-in is switched on in the project;
// while it is false the site runs exactly as before and no sign-in is offered.
// New sign-ups are closed in the project while accounts are off. Before setting `live` to true, reopen them:
// Supabase dashboard → Authentication → Sign In / Providers → "Allow new users to sign up".
window.SVAPNA_ACCOUNT = { url: 'https://nopholknpeevlqpguwdu.supabase.co', key: 'sb_publishable_3J5QYVF20QSGP6jpnCHzQg_QvcwceHr', live: false };
