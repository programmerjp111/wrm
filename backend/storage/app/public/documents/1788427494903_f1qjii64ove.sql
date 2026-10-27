-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: localhost:3306
-- Generation Time: Aug 31, 2026 at 05:12 PM
-- Server version: 5.7.44-48
-- PHP Version: 8.4.24

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `appsdirq_bibleclock`
--

-- --------------------------------------------------------

--
-- Table structure for table `failed_jobs`
--

CREATE TABLE `failed_jobs` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `uuid` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `connection` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `queue` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `payload` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `exception` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `failed_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `migrations`
--

CREATE TABLE `migrations` (
  `id` int(10) UNSIGNED NOT NULL,
  `migration` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `batch` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `migrations`
--

INSERT INTO `migrations` (`id`, `migration`, `batch`) VALUES
(1, '2014_10_12_000000_create_users_table', 1),
(2, '2014_10_12_100000_create_password_reset_tokens_table', 1),
(3, '2019_08_19_000000_create_failed_jobs_table', 1),
(4, '2019_12_14_000001_create_personal_access_tokens_table', 1),
(5, '2026_08_04_072926_create_app_versions_table', 1),
(6, '2026_08_04_073225_create_bible_versions_table', 1),
(7, '2026_08_04_094229_create_devices_table', 1);

-- --------------------------------------------------------

--
-- Table structure for table `password_reset_tokens`
--

CREATE TABLE `password_reset_tokens` (
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `token` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `personal_access_tokens`
--

CREATE TABLE `personal_access_tokens` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `tokenable_type` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tokenable_id` bigint(20) UNSIGNED NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `token` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `abilities` text COLLATE utf8mb4_unicode_ci,
  `last_used_at` timestamp NULL DEFAULT NULL,
  `expires_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `tbl_app_versions`
--

CREATE TABLE `tbl_app_versions` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `version` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `version_code` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `environment` enum('staging','production') COLLATE utf8mb4_unicode_ci DEFAULT 'production',
  `apk_url` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `hardware_type` enum('Unisoc','MediaTek') COLLATE utf8mb4_unicode_ci NOT NULL,
  `release_notes` longtext COLLATE utf8mb4_unicode_ci,
  `is_active` enum('active','inactive') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `tbl_app_versions`
--

INSERT INTO `tbl_app_versions` (`id`, `version`, `version_code`, `environment`, `apk_url`, `hardware_type`, `release_notes`, `is_active`, `created_at`, `updated_at`) VALUES
(1, '3.6.1', '38', 'production', 'https://apps.dynamicdreamz.com/php/bibleclock/public/storage/app_versions/version_361/app-unisoc-release.apk', 'Unisoc', NULL, 'inactive', '2026-08-18 05:17:39', '2026-08-31 05:26:34'),
(2, '3.6.2', '39', 'production', 'https://apps.dynamicdreamz.com/php/bibleclock/public/storage/app_versions/version_362/app-unisoc-release.apk', 'Unisoc', NULL, 'inactive', '2026-08-18 05:19:41', '2026-08-31 05:26:34'),
(3, '3.6.3', '40', 'production', 'https://apps.dynamicdreamz.com/php/bibleclock/public/storage/app_versions/version_363/app-unisoc-release.apk', 'Unisoc', NULL, 'inactive', '2026-08-18 05:21:30', '2026-08-31 05:26:34'),
(4, '3.6.4', '41', 'production', 'https://apps.dynamicdreamz.com/php/bibleclock/public/storage/app_versions/version_364/app-unisoc-release.apk', 'Unisoc', 'This is the release in which we allowed users who had previously updated the app via OTA to access it before we completed proper testing of the Bible Version functionality.', 'active', '2026-08-20 00:04:44', '2026-08-31 05:26:34');

-- --------------------------------------------------------

--
-- Table structure for table `tbl_bible_versions`
--

CREATE TABLE `tbl_bible_versions` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `code` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `watermark` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `environment` enum('staging','production') COLLATE utf8mb4_unicode_ci DEFAULT 'production',
  `description` text COLLATE utf8mb4_unicode_ci,
  `download_json_url` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_active` enum('active','inactive') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  `mark_as_default` int(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `tbl_bible_versions`
--

INSERT INTO `tbl_bible_versions` (`id`, `code`, `name`, `watermark`, `environment`, `description`, `download_json_url`, `is_active`, `mark_as_default`, `created_at`, `updated_at`) VALUES
(6, 'KJV', 'King James Version', NULL, 'production', NULL, 'https://apps.dynamicdreamz.com/php/bibleclock/public/storage/bible_versions/version_kjv/kingjamesversionbible.json', 'active', 1, '2026-08-14 05:58:13', '2026-08-14 05:58:13'),
(21, 'KJV', 'King James Version', 'KJV 2026', 'staging', NULL, 'https://apps.dynamicdreamz.com/php/bibleclock/public/storage/bible_versions/version_kjv/kingjamesversionbible-new.json', 'active', 0, '2026-08-31 00:24:21', '2026-08-31 00:24:21'),
(22, 'NASB', 'New American Standard Bible', 'NASB 2026', 'staging', NULL, 'https://apps.dynamicdreamz.com/php/bibleclock/public/storage/bible_versions/version_nasb/newamericanstandardbible.json', 'active', 0, '2026-08-31 00:26:02', '2026-08-31 00:26:02');

-- --------------------------------------------------------

--
-- Table structure for table `tbl_devices`
--

CREATE TABLE `tbl_devices` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `device_uuid` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `android_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `manufacturer` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `model` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `hardware` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('active','inactive') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  `app_version_id` bigint(20) UNSIGNED DEFAULT NULL,
  `bible_version_id` bigint(20) UNSIGNED DEFAULT NULL,
  `environment` enum('staging','production') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `last_sync_at` datetime DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `tbl_devices`
--

INSERT INTO `tbl_devices` (`id`, `device_uuid`, `android_id`, `manufacturer`, `model`, `hardware`, `status`, `app_version_id`, `bible_version_id`, `environment`, `last_sync_at`, `created_at`, `updated_at`) VALUES
(1, '96430d02-fe69-3691-ac7e-484f4c597f53', NULL, 'incar', 'Q8', 'Unisoc', 'active', 41, 6, NULL, '2026-08-31 11:39:44', '2026-08-18 03:45:34', '2026-08-31 06:09:44'),
(2, '5918d791-6d77-3413-87ed-a56012381c10', NULL, 'incar', 'Q8', 'Unisoc', 'active', 38, 6, NULL, '2026-08-25 10:39:24', '2026-08-18 11:07:21', '2026-08-25 05:09:24'),
(3, 'e3c0e430-fa87-3e18-8fa9-2ea6c0634714', NULL, 'incar', 'Q8', 'Unisoc', 'active', 38, 6, NULL, '2026-08-24 16:25:33', '2026-08-18 16:01:08', '2026-08-24 10:55:33'),
(4, '111545d9-8585-30ac-b58e-7fecc8d56404', NULL, 'incar', 'Q8', 'Unisoc', 'active', 38, 6, NULL, '2026-08-30 17:57:09', '2026-08-18 19:47:35', '2026-08-30 12:27:09'),
(5, '03b7ee07-6696-377d-a681-8b28048a70fc', NULL, 'incar', 'Q8', 'Unisoc', 'active', 41, 6, NULL, '2026-08-24 16:31:13', '2026-08-18 22:01:32', '2026-08-24 11:01:13'),
(6, 'f3e33198-18d1-33a7-9d85-e688cda470b4', NULL, 'incar', 'Q8', 'Unisoc', 'active', 38, NULL, NULL, '2026-08-20 05:11:40', '2026-08-19 11:43:31', '2026-08-19 23:41:40'),
(7, 'c3060e07-3d03-32b3-b6b4-51c9abed522f', NULL, 'incar', 'Q8', 'Unisoc', 'active', 41, 6, NULL, '2026-08-20 13:15:05', '2026-08-19 12:25:47', '2026-08-20 07:45:05'),
(8, '1ecb50a1-af62-35d9-956e-15698784d0d6', NULL, 'incar', 'Q8', 'Unisoc', 'active', 38, 6, NULL, '2026-08-19 19:01:05', '2026-08-19 13:30:00', '2026-08-19 13:31:05'),
(9, '87314f7d-ab0c-3d47-98f2-593f818707d2', NULL, 'incar', 'Q8', 'Unisoc', 'active', 38, NULL, NULL, '2026-08-19 19:03:46', '2026-08-19 13:30:30', '2026-08-19 13:33:46'),
(10, 'deec036a-239f-34e7-b764-f8eccdbc03eb', NULL, 'incar', 'Q8', 'Unisoc', 'active', 40, NULL, NULL, '2026-08-19 20:38:25', '2026-08-19 13:30:52', '2026-08-19 15:08:25'),
(11, '75050034-3e55-3db6-ae11-fe1ef5beeef6', NULL, 'incar', 'Q8', 'Unisoc', 'active', 38, 6, NULL, '2026-08-19 19:04:36', '2026-08-19 13:34:06', '2026-08-19 13:34:36'),
(12, 'c299355f-2e5a-3e93-a099-e39e999b03a6', NULL, 'incar', 'Q8', 'Unisoc', 'active', 38, 6, NULL, '2026-08-19 19:04:11', '2026-08-19 13:34:09', '2026-08-19 13:34:11'),
(13, 'a2ade8ce-0fdb-3a35-9022-14d8201408c8', NULL, 'incar', 'Q8', 'Unisoc', 'active', 38, 6, NULL, '2026-08-19 19:08:11', '2026-08-19 13:38:03', '2026-08-19 13:38:11'),
(14, 'ae271874-6221-3350-88a6-4f5213a11bb1', NULL, 'incar', 'Q8', 'Unisoc', 'active', 40, 6, NULL, '2026-08-19 19:39:38', '2026-08-19 14:08:39', '2026-08-19 14:09:38'),
(15, '2521093c-906d-3af8-9340-86aa1d38b6e8', NULL, 'incar', 'Q8', 'Unisoc', 'active', 38, 6, NULL, '2026-08-19 20:56:53', '2026-08-19 15:26:53', '2026-08-19 15:26:53'),
(16, '064f816b-460e-3d1f-8a91-3961e845aac4', NULL, 'unknown', 'Android SDK built for arm64', 'MediaTek', 'active', 37, 6, NULL, '2026-08-20 07:27:19', '2026-08-19 23:34:46', '2026-08-20 01:57:19'),
(17, 'ab5ebbb1-dcef-3b3c-b894-d8d83c41cf7f', NULL, 'unknown', 'Android SDK built for arm64', 'MediaTek', 'active', 37, 6, 'staging', '2026-08-21 12:44:15', '2026-08-21 06:30:56', '2026-08-21 07:14:15'),
(22, 'ccd2876d-00b7-3297-8801-2fa26bbf1559', NULL, 'unknown', 'Android SDK built for arm64', 'MediaTek', 'active', 37, 6, 'staging', '2026-08-24 07:24:19', '2026-08-24 00:50:37', '2026-08-24 01:54:19'),
(23, 'dd832062-dfc6-39d2-9880-0a64b5d4c341', NULL, 'incar', 'Q8', 'Unisoc', 'active', 37, 6, 'production', '2026-08-24 06:33:22', '2026-08-24 01:03:22', '2026-08-24 01:03:22');

-- --------------------------------------------------------

--
-- Table structure for table `tbl_version_histories`
--

CREATE TABLE `tbl_version_histories` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `device_uuid` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `app_version_id` bigint(20) UNSIGNED DEFAULT NULL,
  `bible_version_id` bigint(20) UNSIGNED DEFAULT NULL,
  `status` enum('current','replaced') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'current',
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `tbl_version_histories`
--

INSERT INTO `tbl_version_histories` (`id`, `device_uuid`, `app_version_id`, `bible_version_id`, `status`, `created_at`, `updated_at`) VALUES
(1, '111545d9-8585-30ac-b58e-7fecc8d56404', 38, NULL, 'replaced', '2026-08-30 11:48:11', '2026-08-30 11:49:13'),
(2, '111545d9-8585-30ac-b58e-7fecc8d56404', 38, NULL, 'replaced', '2026-08-30 11:49:13', '2026-08-30 11:50:54'),
(3, '111545d9-8585-30ac-b58e-7fecc8d56404', NULL, 6, 'replaced', '2026-08-30 11:49:31', '2026-08-30 11:59:53'),
(4, '111545d9-8585-30ac-b58e-7fecc8d56404', 38, NULL, 'replaced', '2026-08-30 11:50:54', '2026-08-30 11:55:19'),
(5, '111545d9-8585-30ac-b58e-7fecc8d56404', 38, NULL, 'replaced', '2026-08-30 11:55:20', '2026-08-30 11:57:27'),
(6, '111545d9-8585-30ac-b58e-7fecc8d56404', 38, NULL, 'replaced', '2026-08-30 11:57:27', '2026-08-30 12:04:51'),
(7, '111545d9-8585-30ac-b58e-7fecc8d56404', NULL, 6, 'current', '2026-08-30 11:59:53', '2026-08-30 11:59:53'),
(8, '111545d9-8585-30ac-b58e-7fecc8d56404', 38, NULL, 'replaced', '2026-08-30 12:04:51', '2026-08-30 12:27:09'),
(9, '111545d9-8585-30ac-b58e-7fecc8d56404', 38, NULL, 'current', '2026-08-30 12:27:09', '2026-08-30 12:27:09'),
(10, '96430d02-fe69-3691-ac7e-484f4c597f53', 41, NULL, 'current', '2026-08-31 06:09:44', '2026-08-31 06:09:44');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email_verified_at` timestamp NULL DEFAULT NULL,
  `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `remember_token` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `email_verified_at`, `password`, `remember_token`, `created_at`, `updated_at`) VALUES
(1, 'Admin', 'bibleinfo@gmail.com', NULL, '$2y$12$L3IdM88sRSuCov.WvExPtudnIgbE6yBHRXYb52Grb6.Tk/uEJUlt2', 'LJj6cJyE4WbWuHXG3sA285p18D4M5X1wNyrUIWyUtda1gOXHZMgfXdYEhpWB', '2026-08-04 02:07:06', '2026-08-04 04:42:01');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `failed_jobs`
--
ALTER TABLE `failed_jobs`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `failed_jobs_uuid_unique` (`uuid`);

--
-- Indexes for table `migrations`
--
ALTER TABLE `migrations`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `password_reset_tokens`
--
ALTER TABLE `password_reset_tokens`
  ADD PRIMARY KEY (`email`);

--
-- Indexes for table `personal_access_tokens`
--
ALTER TABLE `personal_access_tokens`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `personal_access_tokens_token_unique` (`token`),
  ADD KEY `personal_access_tokens_tokenable_type_tokenable_id_index` (`tokenable_type`,`tokenable_id`);

--
-- Indexes for table `tbl_app_versions`
--
ALTER TABLE `tbl_app_versions`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `tbl_bible_versions`
--
ALTER TABLE `tbl_bible_versions`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `tbl_devices`
--
ALTER TABLE `tbl_devices`
  ADD PRIMARY KEY (`id`),
  ADD KEY `tbl_devices_app_version_id_foreign` (`app_version_id`),
  ADD KEY `tbl_devices_bible_version_id_foreign` (`bible_version_id`);

--
-- Indexes for table `tbl_version_histories`
--
ALTER TABLE `tbl_version_histories`
  ADD PRIMARY KEY (`id`),
  ADD KEY `tbl_version_histories_app_version_id_foreign` (`app_version_id`),
  ADD KEY `tbl_version_histories_bible_version_id_foreign` (`bible_version_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `users_email_unique` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `failed_jobs`
--
ALTER TABLE `failed_jobs`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `migrations`
--
ALTER TABLE `migrations`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `personal_access_tokens`
--
ALTER TABLE `personal_access_tokens`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `tbl_app_versions`
--
ALTER TABLE `tbl_app_versions`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `tbl_bible_versions`
--
ALTER TABLE `tbl_bible_versions`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=23;

--
-- AUTO_INCREMENT for table `tbl_devices`
--
ALTER TABLE `tbl_devices`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=26;

--
-- AUTO_INCREMENT for table `tbl_version_histories`
--
ALTER TABLE `tbl_version_histories`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `tbl_devices`
--
ALTER TABLE `tbl_devices`
  ADD CONSTRAINT `tbl_devices_bible_version_id_foreign` FOREIGN KEY (`bible_version_id`) REFERENCES `tbl_bible_versions` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `tbl_version_histories`
--
ALTER TABLE `tbl_version_histories`
  ADD CONSTRAINT `tbl_version_histories_bible_version_id_foreign` FOREIGN KEY (`bible_version_id`) REFERENCES `tbl_bible_versions` (`id`) ON DELETE SET NULL;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
