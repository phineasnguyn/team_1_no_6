FROM php:8.6.0-apache
COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer
RUN apt-get update && apt-get install -y --no-install-recommends unzip libonig-dev && rm -rf /var/lib/apt/lists/* \
    && docker-php-ext-install pdo_mysql mbstring && a2enmod rewrite \
    && printf '<Directory /var/www/html>\nAllowOverride All\n</Directory>\n' > /etc/apache2/conf-enabled/winter.conf \
    && printf 'upload_max_filesize=3M\npost_max_size=5M\n' > /usr/local/etc/php/conf.d/shop.ini \
    && sed -i 's/combined$/winter/' /etc/apache2/sites-available/000-default.conf \
    && printf 'LogFormat "%%h %%t %%m %%U %%>s" winter\n' >> /etc/apache2/conf-enabled/winter.conf
WORKDIR /var/www/html
COPY composer.* ./
RUN composer install --no-interaction --prefer-dist
COPY . .
RUN mkdir -p batch/log && chown www-data:www-data web/avatar batch/log
