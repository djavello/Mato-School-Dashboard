<?php
/**
 * Plugin Name: SWFL Panel School
 * Version: 1.0.0
 * Description: Vista previa para compartir el dashboard público de Mato School.
 */
defined('ABSPATH') || exit;
add_action('template_redirect',static function(){
 if (parse_url($_SERVER['REQUEST_URI'] ?? '',PHP_URL_PATH)!=='/panel-mato-school/' || !in_array($_SERVER['REQUEST_METHOD'],['GET','HEAD'],true)) return;
 $url='https://script.google.com/macros/s/AKfycbyWcKVth0Nqk9zGrOLdqRsvCeHWvzWLSt0XXsfvemkY4GnCG68NXjV6a1PxlrEgNNY/exec';
 $image=esc_url(plugins_url('panel.jpg',__FILE__));
 $link=esc_url(home_url('/panel-mato-school/'));
 $desc='Consulta los accesos al formulario, las solicitudes y las matrículas de Mato School por canal de captación.';
 status_header(200);
 header('Content-Type: text/html; charset=UTF-8');
 ?>
<!doctype html><html lang="es"><head><meta charset="utf-8">
<title>Mato School | Dashboard de captación</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,follow">
<meta property="og:type" content="website">
<meta property="og:url" content="<?= $link ?>">
<meta property="og:title" content="Mato School | Dashboard de captación">
<meta property="og:description" content="<?= $desc ?>">
<meta property="og:image" content="<?= $image ?>">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Dashboard de captación de Mato School">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="<?= $image ?>">
<meta name="twitter:title" content="Mato School | Dashboard de captación">
<meta name="twitter:description" content="<?= $desc ?>">
<meta name="description" content="<?= $desc ?>">
<style>body{margin:5% auto;max-width:720px;text-align:center;background:#0a2342;font:18px system-ui;color:white}img{width:100%}a{color:#77e4c4}</style>
</head><body><a id="panel" href="<?= esc_url($url) ?>"><img src="<?= $image ?>" alt="Mato School"><br>Abrir el dashboard de Mato School</a>
<script>location.replace(document.getElementById('panel').href)</script></body></html>
<?php
 exit;
},-99);
