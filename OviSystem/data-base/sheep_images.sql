-- Etapa 07 - Galeria de imagens (relação 1:N: uma ovelha tem várias imagens)
-- Pressupõe que a tabela `sheeps` existe e que `sheeps.id` é INT.
-- Se o tipo/nome da PK for diferente, ajuste `sheeps_id` e a FOREIGN KEY.

CREATE TABLE IF NOT EXISTS `sheep_images` (
    `id` INT NOT NULL AUTO_INCREMENT,
    `sheeps_id` INT NOT NULL,
    `image_path` VARCHAR(255) NOT NULL,
    `alt_text` VARCHAR(255) DEFAULT NULL,
    `position` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_sheep_images_sheeps_id` (`sheeps_id`),
    CONSTRAINT `fk_sheep_images_sheeps`
        FOREIGN KEY (`sheeps_id`) REFERENCES `sheeps` (`id`)
        ON UPDATE CASCADE
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
