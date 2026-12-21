FROM nginx:alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html styles.css app.js robots.txt sitemap.xml site.webmanifest /usr/share/nginx/html/
COPY data /usr/share/nginx/html/data
COPY assets /usr/share/nginx/html/assets

EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
