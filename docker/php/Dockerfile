FROM php:8.5-fpm-alpine

RUN apk add --no-cache \
    icu-dev \
    libzip-dev \
    mysql-client \
    git \
    unzip \
    && docker-php-ext-install -j$(nproc) \
        pdo_mysql \
        intl \
        zip

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/backend