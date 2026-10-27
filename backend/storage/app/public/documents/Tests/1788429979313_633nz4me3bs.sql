-- phpMyAdmin SQL Dump
-- version 5.2.0
-- https://www.phpmyadmin.net/
--
-- Host: localhost
-- Generation Time: Aug 27, 2026 at 08:44 AM
-- Server version: 10.4.27-MariaDB
-- PHP Version: 8.1.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `wrm`
--

-- --------------------------------------------------------

--
-- Table structure for table `sequelize_meta`
--

CREATE TABLE `sequelize_meta` (
  `name` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_unicode_ci;

--
-- Dumping data for table `sequelize_meta`
--

INSERT INTO `sequelize_meta` (`name`) VALUES
('20240001000001-create-tbl-agency-details.js'),
('20240001000002-create-tbl-agent-types.js'),
('20240001000003-create-tbl-agents.js'),
('20240001000004-create-tbl-documents.js'),
('20240001000004-create-tbl-photographer-styles.js'),
('20240001000005-create-tbl-photographers.js'),
('20240001000006-create-tbl-photographer-packages.js'),
('20240001000007-create-tbl-workflows.js'),
('20240001000008-create-tbl-phases.js'),
('20240001000009-create-tbl-stages.js'),
('20240001000010-add-agent-to-tbl-stages.js'),
('20240001000011-replace-agent-with-agent-id-in-tbl-stages.js'),
('20240001000012-add-rules-to-tbl-stages.js'),
('20240001000013-create-tbl-email-templates.js'),
('20240001000014-create-tbl-photographer-galleries.js'),
('20240001000015-create-tbl-role-access.js'),
('20240001000016-add-email-to-tbl-users.js'),
('20240001000017-add-auth-to-tbl-users.js'),
('20240001000018-remove-username-from-tbl-users.js'),
('20240001000019-add-calendly-to-tbl-users.js');

-- --------------------------------------------------------

--
-- Table structure for table `tbl_agency_details`
--

CREATE TABLE `tbl_agency_details` (
  `id` int(10) UNSIGNED NOT NULL,
  `business_name` varchar(255) NOT NULL,
  `contact_email` varchar(255) NOT NULL,
  `instagram` varchar(255) DEFAULT '',
  `facebook` varchar(255) DEFAULT '',
  `address` text DEFAULT NULL,
  `timezone` varchar(255) DEFAULT 'America/Denver',
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `tbl_agency_details`
--

INSERT INTO `tbl_agency_details` (`id`, `business_name`, `contact_email`, `instagram`, `facebook`, `address`, `timezone`, `created_at`, `updated_at`) VALUES
(1, 'Wilhelmina Rocky Mountains', '', '', '', 'Wilhelmina Rocky Mountains\n209 Kalamath Street #10\nDenver, CO 80223\n720-382-1512', 'America/Denver', '2026-08-21 05:48:45', '2026-08-26 04:57:09');

-- --------------------------------------------------------

--
-- Table structure for table `tbl_agent_types`
--

CREATE TABLE `tbl_agent_types` (
  `id` int(10) UNSIGNED NOT NULL,
  `type` enum('divisions','duties') NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `tbl_agent_types`
--

INSERT INTO `tbl_agent_types` (`id`, `type`, `name`, `description`, `created_at`, `updated_at`) VALUES
(1, 'divisions', 'division', '', '2026-08-21 06:21:02', '2026-08-26 04:50:04'),
(2, 'duties', 'duties', '', '2026-08-21 06:21:07', '2026-08-26 04:50:11');

-- --------------------------------------------------------

--
-- Table structure for table `tbl_documents`
--

CREATE TABLE `tbl_documents` (
  `id` int(10) UNSIGNED NOT NULL,
  `parent_id` int(10) UNSIGNED DEFAULT NULL,
  `name` varchar(255) NOT NULL,
  `type` enum('folder','file') NOT NULL,
  `file_path` varchar(500) DEFAULT NULL,
  `size` varchar(255) DEFAULT NULL,
  `mime_type` varchar(255) DEFAULT NULL,
  `created_by` int(10) UNSIGNED DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `tbl_documents`
--

INSERT INTO `tbl_documents` (`id`, `parent_id`, `name`, `type`, `file_path`, `size`, `mime_type`, `created_by`, `created_at`, `updated_at`) VALUES
(1, NULL, 'asdsadaoko', 'folder', NULL, NULL, NULL, NULL, '2026-08-24 04:19:48', '2026-08-26 04:31:34'),
(2, NULL, '1787222023742_wyrqg8ti2qc.docx', 'file', '1787545193521_98weojl2uyw.docx', '226485', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', NULL, '2026-08-24 04:19:53', '2026-08-24 04:19:53');

-- --------------------------------------------------------

--
-- Table structure for table `tbl_email_templates`
--

CREATE TABLE `tbl_email_templates` (
  `id` int(10) UNSIGNED NOT NULL,
  `title` varchar(255) NOT NULL,
  `subject` varchar(255) NOT NULL,
  `body` longtext DEFAULT NULL,
  `status` enum('active','inactive') NOT NULL DEFAULT 'active',
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `tbl_email_templates`
--

INSERT INTO `tbl_email_templates` (`id`, `title`, `subject`, `body`, `status`, `created_at`, `updated_at`) VALUES
(1, 'Portfolio Book & Comp Cards Pick-Up', 'Portfolio Book & Comp Cards Pick-Up - Wilhelmina Rocky Mountains', '<h2 style=\"-webkit-text-stroke-width:0px;background-color:rgb(255, 255, 255);box-sizing:border-box;color:rgb(0, 0, 0);font-family:DauphinPlain;font-size:24px;font-style:normal;font-variant-caps:normal;font-variant-ligatures:normal;font-weight:400;letter-spacing:normal;line-height:24px;margin:0px 0px 10px;orphans:2;padding:0px;text-align:left;text-decoration-color:initial;text-decoration-style:initial;text-decoration-thickness:initial;text-indent:0px;text-transform:none;white-space:normal;widows:2;word-spacing:0px;\">What is Lorem Ipsum?</h2><p style=\"-webkit-text-stroke-width:0px;background-color:rgb(255, 255, 255);box-sizing:border-box;color:rgb(0, 0, 0);font-family:&quot;Open Sans&quot;, Arial, sans-serif;font-size:14px;font-style:normal;font-variant-caps:normal;font-variant-ligatures:normal;font-weight:400;letter-spacing:normal;margin:0px 0px 15px;orphans:2;padding:0px;text-align:justify;text-decoration-color:initial;text-decoration-style:initial;text-decoration-thickness:initial;text-indent:0px;text-transform:none;white-space:normal;widows:2;word-spacing:0px;\"><strong style=\"box-sizing:border-box;margin:0px;padding:0px;\">Lorem Ipsum</strong> is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry\'s standard dummy text ever since 1966, when designers at Letraset and James Mosley, the librarian at St Bride Printing Library in London, took a 1914 Cicero translation and scrambled it to make dummy text for Letraset\'s Body Type sheets. It has survived not only many decades, but also the leap into electronic typesetting, remaining essentially unchanged. It was popularised thanks to these sheets and more recently with desktop publishing software like Aldus PageMaker and Microsoft Word including versions of Lorem Ipsum.</p><p style=\"-webkit-text-stroke-width:0px;background-color:rgb(255, 255, 255);box-sizing:border-box;color:rgb(0, 0, 0);font-family:&quot;Open Sans&quot;, Arial, sans-serif;font-size:14px;font-style:normal;font-variant-caps:normal;font-variant-ligatures:normal;font-weight:400;letter-spacing:normal;margin:0px 0px 15px;orphans:2;padding:0px;text-align:justify;text-decoration-color:initial;text-decoration-style:initial;text-decoration-thickness:initial;text-indent:0px;text-transform:none;white-space:normal;widows:2;word-spacing:0px;\">Lorem Ipsum has been the industry\'s standard dummy text ever since 1966, when designers at Letraset and James Mosley, the librarian at St Bride Printing Library in London, took a 1914 Cicero translation and scrambled it to make dummy text for Letraset\'s Body Type sheets. It has survived not only many decades, but also the leap into electronic typesetting, remaining essentially unchanged. It was popularised thanks to these sheets and more recently with desktop publishing software like Aldus PageMaker and Microsoft Word including versions of Lorem Ipsum.</p>', 'active', '2026-08-24 05:49:43', '2026-08-25 10:37:54'),
(2, 'Welcome Agent Account', 'Welcome to Wilhelmina Rocky Mountains - Your Agent Account Details', '<p>Dear <strong>[firstName]</strong>,</p><p>Welcome to <strong>Wilhelmina Rocky Mountains</strong>! We are thrilled to have you join our team as an Agent.</p><p>Your agent portal account has been successfully created. Below are your login credentials to access the administrative portal:</p><p>&nbsp;</p><p><strong>Portal Login Credentials:</strong><br><strong>Email:</strong> [email]<br><strong>Temporary Password:</strong> [password]<br><br>Please log in and update your password under settings after your initial sign in.</p><p>Best regards,<br><strong>Wilhelmina Rocky Mountains Team</strong></p>', 'active', '2026-08-25 12:56:14', '2026-08-25 12:58:12');

-- --------------------------------------------------------

--
-- Table structure for table `tbl_meetings`
--

CREATE TABLE `tbl_meetings` (
  `id` int(10) UNSIGNED NOT NULL,
  `agent_id` int(10) UNSIGNED DEFAULT NULL,
  `talent_id` varchar(255) DEFAULT NULL,
  `talent_name` varchar(255) NOT NULL,
  `talent_email` varchar(255) NOT NULL,
  `title` varchar(255) NOT NULL,
  `event_type` varchar(255) DEFAULT 'General Meeting',
  `start_time` datetime NOT NULL,
  `end_time` datetime DEFAULT NULL,
  `duration_minutes` int(11) NOT NULL DEFAULT 30,
  `meeting_link` varchar(255) DEFAULT NULL,
  `status` enum('scheduled','completed','cancelled','rescheduled') NOT NULL DEFAULT 'scheduled',
  `notes` text DEFAULT NULL,
  `calendly_event_id` varchar(255) DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `tbl_phases`
--

CREATE TABLE `tbl_phases` (
  `id` int(10) UNSIGNED NOT NULL,
  `workflow_id` int(10) UNSIGNED NOT NULL,
  `name` varchar(255) NOT NULL,
  `descriptions` text DEFAULT NULL,
  `duration` int(11) DEFAULT NULL COMMENT 'Days',
  `sort_order` int(11) NOT NULL DEFAULT 0,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `tbl_phases`
--

INSERT INTO `tbl_phases` (`id`, `workflow_id`, `name`, `descriptions`, `duration`, `sort_order`, `created_at`, `updated_at`) VALUES
(1, 1, 'Phase 1 - Onboarding', 'Signing, onboarding and the first test — everything before the talent has usable images.', 90, 1, '2026-08-25 05:10:21', '2026-08-27 06:13:05'),
(2, 1, 'Phase 2 - Development', 'Workshops and digitals — building craft and refreshing materials.', 90, 2, '2026-08-25 05:10:21', '2026-08-27 06:13:08'),
(3, 1, 'Phase 3 - Testing & Auditions', 'Continued testing and audition work while shoots are tracked.', 90, 3, '2026-08-25 05:10:21', '2026-08-27 06:13:08'),
(4, 1, 'Phase 4 - Evaluation', 'Mock casting, evaluation and division placement.', 90, 4, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(5, 2, 'Phase 1 - Onboarding', 'Signing, onboarding and the first test — everything before the talent has usable images.', 90, 1, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(6, 2, 'Phase 2 - Development', 'Workshops and digitals — building craft and refreshing materials.', 90, 2, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(7, 2, 'Phase 3 - Testing & Auditions', 'Continued testing and audition work while shoots are tracked.', 90, 3, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(8, 2, 'Phase 4 - Evaluation', 'Mock casting, evaluation and division placement.', 90, 4, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(9, 3, 'Phase 1 - Onboarding', 'Signing, onboarding and the first test — everything before the talent has usable images.', 90, 1, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(10, 3, 'Phase 2 - Development', 'Workshops and digitals — building craft and refreshing materials.', 90, 2, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(11, 3, 'Phase 3 - Testing & Auditions', 'Continued testing and audition work while shoots are tracked.', 90, 3, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(12, 4, 'Phase 1 - Onboarding', 'Signing, onboarding and the first test — everything before the talent has usable images.', 90, 1, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(13, 4, 'Phase 2 - Development', 'Workshops and digitals — building craft and refreshing materials.', 90, 2, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(14, 4, 'Phase 3 - Testing & Auditions', 'Continued testing and audition work while shoots are tracked.', 90, 3, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(15, 4, 'Phase 4 - Evaluation', 'Mock casting, evaluation and division placement.', 90, 4, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(16, 5, 'Phase 1 - Onboarding', 'Signing, onboarding and the first test — everything before the talent has usable images.', 90, 1, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(17, 5, 'Phase 2 - Development', 'Workshops and digitals — building craft and refreshing materials.', 90, 2, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(18, 5, 'Phase 3 - Testing & Auditions', 'Continued testing and audition work while shoots are tracked.', 90, 3, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(19, 5, 'Phase 4 - Evaluation', 'Mock casting, evaluation and division placement.', 90, 4, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(20, 6, 'Phase 1 - Onboarding', 'Signing, onboarding and the first test — everything before the talent has usable images.', 90, 1, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(21, 6, 'Phase 2 - Development', 'Workshops and digitals — building craft and refreshing materials.', 90, 2, '2026-08-25 05:10:21', '2026-08-25 05:10:21');

-- --------------------------------------------------------

--
-- Table structure for table `tbl_photographers`
--

CREATE TABLE `tbl_photographers` (
  `id` int(10) UNSIGNED NOT NULL,
  `type` enum('represented','out_of_town') NOT NULL DEFAULT 'represented',
  `profile_photo` varchar(255) DEFAULT NULL,
  `photographer_style_id` int(10) UNSIGNED DEFAULT NULL,
  `first_name` varchar(255) NOT NULL,
  `last_name` varchar(255) NOT NULL,
  `email` varchar(255) DEFAULT NULL,
  `phone_number` varchar(255) DEFAULT NULL,
  `website` varchar(255) DEFAULT NULL,
  `resource` varchar(255) DEFAULT NULL,
  `rate` decimal(10,2) DEFAULT NULL,
  `instagram` varchar(255) DEFAULT NULL,
  `bio` longtext DEFAULT NULL,
  `payment_terms` longtext DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `tbl_photographers`
--

INSERT INTO `tbl_photographers` (`id`, `type`, `profile_photo`, `photographer_style_id`, `first_name`, `last_name`, `email`, `phone_number`, `website`, `resource`, `rate`, `instagram`, `bio`, `payment_terms`, `created_at`, `updated_at`) VALUES
(1, 'represented', NULL, 1, 'Dd', 'James', 'programmer111.dynamicdreamz@gmail.com', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-08-21 06:01:18', '2026-08-21 06:01:18');

-- --------------------------------------------------------

--
-- Table structure for table `tbl_photographer_galleries`
--

CREATE TABLE `tbl_photographer_galleries` (
  `id` int(10) UNSIGNED NOT NULL,
  `photographer_id` int(10) UNSIGNED NOT NULL,
  `image` varchar(500) NOT NULL,
  `size` varchar(255) DEFAULT NULL,
  `mime_type` varchar(255) DEFAULT NULL,
  `created_by` int(10) UNSIGNED DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `tbl_photographer_galleries`
--

INSERT INTO `tbl_photographer_galleries` (`id`, `photographer_id`, `image`, `size`, `mime_type`, `created_by`, `created_at`, `updated_at`) VALUES
(1, 1, 'app/public/photographer-gallery/1/img-1787292262204-ffiux36bi6l.jpeg', '6085', 'image/jpeg', NULL, '2026-08-21 06:04:22', '2026-08-21 06:04:22'),
(2, 1, 'app/public/photographer-gallery/1/img-1787292262204-0u8iqwy7rd7.jpg', '2048411', 'image/jpeg', NULL, '2026-08-21 06:04:22', '2026-08-21 06:04:22'),
(3, 1, 'app/public/photographer-gallery/1/img-1787292262214-2pbhjtiwhbz.jpg', '348626', 'image/jpeg', NULL, '2026-08-21 06:04:22', '2026-08-21 06:04:22'),
(5, 1, 'app/public/photographer-gallery/1/img-1787292262221-3brevig77fe.png', '107023', 'image/png', NULL, '2026-08-21 06:04:22', '2026-08-21 06:04:22'),
(6, 1, 'app/public/photographer-gallery/1/img-1787292262222-5z5hj1rs8g.svg', '5630', 'image/svg+xml', NULL, '2026-08-21 06:04:22', '2026-08-21 06:04:22');

-- --------------------------------------------------------

--
-- Table structure for table `tbl_photographer_packages`
--

CREATE TABLE `tbl_photographer_packages` (
  `id` int(10) UNSIGNED NOT NULL,
  `photographer_id` int(10) UNSIGNED NOT NULL,
  `photo` varchar(255) DEFAULT NULL,
  `title` varchar(255) NOT NULL,
  `description` longtext DEFAULT NULL,
  `shoot_duration` varchar(255) DEFAULT NULL,
  `price` decimal(10,2) DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `tbl_photographer_styles`
--

CREATE TABLE `tbl_photographer_styles` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `tbl_photographer_styles`
--

INSERT INTO `tbl_photographer_styles` (`id`, `name`, `description`, `created_at`, `updated_at`) VALUES
(1, 'adult', '', '2026-08-21 06:01:01', '2026-08-26 04:53:13');

-- --------------------------------------------------------

--
-- Table structure for table `tbl_stages`
--

CREATE TABLE `tbl_stages` (
  `id` int(10) UNSIGNED NOT NULL,
  `phase_id` int(10) UNSIGNED NOT NULL,
  `parent_id` int(10) UNSIGNED DEFAULT NULL,
  `name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `agent_id` int(10) UNSIGNED DEFAULT NULL,
  `duration` int(11) DEFAULT NULL COMMENT 'Days',
  `rules` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`rules`)),
  `sort_order` int(11) NOT NULL DEFAULT 0,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `tbl_stages`
--

INSERT INTO `tbl_stages` (`id`, `phase_id`, `parent_id`, `name`, `description`, `agent_id`, `duration`, `rules`, `sort_order`, `created_at`, `updated_at`) VALUES
(1, 1, NULL, 'NDA', 'E-sign + agent approval', 3, 3, '[{\"id\":\"rule-seed1\",\"trigger\":\"start\",\"label\":\"Send Email — NDA Ready to Start\"},{\"id\":\"rule-seed2\",\"trigger\":\"end\",\"label\":\"Keep Open Step — Adult · Sign NDA Document & Submit\"},{\"id\":\"rule-seed3\",\"trigger\":\"end\",\"label\":\"Keep Open Step — Minor · Sign NDA Document & Submit\"},{\"id\":\"rule-seed4\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 1, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(2, 1, NULL, 'Contract', 'E-sign + agent approval', 3, 3, '[{\"id\":\"rule-seed5\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 2, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(3, 1, NULL, 'Booking Platform Setup', 'Portfolio Pad · agent verifies', 3, 5, '[{\"id\":\"rule-seed6\",\"trigger\":\"end\",\"label\":\"Keep Open Step — Portfolio Pad Access\"},{\"id\":\"rule-seed7\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 3, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(4, 1, NULL, 'Welcome Seminar', '4 assigned variants · agent verifies', 3, 7, '[{\"id\":\"rule-seed8\",\"trigger\":\"start\",\"label\":\"Send Email — Welcome Seminar\"},{\"id\":\"rule-seed9\",\"trigger\":\"start\",\"label\":\"Send Push Notification — Welcome Seminar\"},{\"id\":\"rule-seed10\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 4, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(5, 1, NULL, 'New Face Orientation', 'Copy + resources', 3, 2, '[{\"id\":\"rule-seed11\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 5, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(6, 1, NULL, 'Development', '3 assigned types + self-tape upload', 3, 30, '[{\"id\":\"rule-seed12\",\"trigger\":\"start\",\"label\":\"Send Email — Development Ready to Start\"},{\"id\":\"rule-seed13\",\"trigger\":\"start\",\"label\":\"Send Push Notification — Development Ready to Start\"},{\"id\":\"rule-seed14\",\"trigger\":\"end\",\"label\":\"Close Development Stage\",\"isDefault\":true}]', 6, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(7, 1, NULL, 'Testing', 'Photographer selection + booking', 3, 14, '[{\"id\":\"rule-seed15\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 7, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(8, 1, NULL, 'Testing Preparation', 'Homework + upload groups', 3, 10, '[{\"id\":\"rule-seed16\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 8, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(9, 1, NULL, 'Images Pending', 'Agent-internal tracking', 3, 5, '[{\"id\":\"rule-seed17\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 9, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(10, 1, NULL, 'At-home Digitals & Videos', 'Upload + agent review', 3, 7, '[{\"id\":\"rule-seed18\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 10, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(11, 1, NULL, 'Booking Orientation', 'Copy + resources', 3, 2, '[{\"id\":\"rule-seed19\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 11, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(12, 1, NULL, 'Casting Platforms', 'Profile creation + verification', 3, 5, '[{\"id\":\"rule-seed20\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 12, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(13, 1, NULL, 'Portfolio Book & Comp Cards', 'Payment + agent approval', 3, 10, '[{\"id\":\"rule-seed21\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 13, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(14, 2, NULL, 'Pending Phase 2', 'Agent-internal gate', 3, 1, '[{\"id\":\"rule-seed22\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 1, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(15, 2, NULL, 'Development Workshop', 'In person · attendance', 3, 10, '[{\"id\":\"rule-seed23\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 2, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(16, 2, NULL, 'Evaluation outcome', 'Routes by evaluation result', NULL, NULL, '[{\"id\":\"rule-seed24\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 3, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(17, 2, NULL, 'Runway Workshop', 'Optional stage · off by default', 3, 7, '[{\"id\":\"rule-seed25\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 4, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(18, 2, NULL, 'Agency/Photographer Digitals', 'Booking + agent review', 3, 14, '[{\"id\":\"rule-seed26\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 5, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(19, 2, NULL, 'Photographer/At-home Digitals', 'Upload + agent review', 3, 7, '[{\"id\":\"rule-seed27\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 6, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(20, 2, NULL, 'Advanced Audition Workshop', 'Optional stage · off by default', 3, 7, '[{\"id\":\"rule-seed28\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 7, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(21, 3, NULL, 'Pending Phase 3', 'Agent-internal gate', 3, 1, '[{\"id\":\"rule-seed29\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 1, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(22, 3, NULL, 'Advanced Audition Workshop', 'In person or virtual', 3, 7, '[{\"id\":\"rule-seed30\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 2, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(23, 3, NULL, 'Continued Testing', 'Photographer selection', 3, 14, '[{\"id\":\"rule-seed31\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 3, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(24, 3, NULL, 'OOT Continued Testing', 'Optional stage · off by default', 3, 14, '[{\"id\":\"rule-seed32\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 4, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(25, 3, NULL, 'Shoot Tracking', 'Agent-internal tracking', 3, 21, '[{\"id\":\"rule-seed33\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 6, '2026-08-25 05:10:21', '2026-08-25 05:20:23'),
(26, 3, NULL, 'Pending Phase 4', 'Agent-internal gate', 3, 1, '[{\"id\":\"rule-seed34\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 5, '2026-08-25 05:10:21', '2026-08-25 05:20:23'),
(27, 4, NULL, 'Pending Phase 4', 'Agent-internal gate', 3, 1, '[{\"id\":\"rule-seed35\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 1, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(28, 4, NULL, 'Mock Casting & Evaluation', 'In person or virtual', 3, 21, '[{\"id\":\"rule-seed36\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 2, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(29, 4, NULL, 'Evaluation outcome', 'Routes by evaluation result', NULL, NULL, '[{\"id\":\"rule-seed37\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 3, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(30, 4, NULL, 'Division Placement', 'Agent-internal decision', 3, 5, '[{\"id\":\"rule-seed38\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 4, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(31, 4, NULL, 'Development Complete', 'Copy + resources', 3, 2, '[{\"id\":\"rule-seed39\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 5, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(32, 4, NULL, 'Resource Library', 'Copy + resources', 3, 2, '[{\"id\":\"rule-seed40\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 6, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(33, 5, NULL, 'NDA', 'E-sign + agent approval', 3, 3, '[{\"id\":\"rule-seed1\",\"trigger\":\"start\",\"label\":\"Send Email — NDA Ready to Start\"},{\"id\":\"rule-seed2\",\"trigger\":\"end\",\"label\":\"Keep Open Step — Adult · Sign NDA Document & Submit\"},{\"id\":\"rule-seed3\",\"trigger\":\"end\",\"label\":\"Keep Open Step — Minor · Sign NDA Document & Submit\"},{\"id\":\"rule-seed4\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 1, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(34, 5, NULL, 'Contract', 'E-sign + agent approval', 3, 3, '[{\"id\":\"rule-seed5\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 2, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(35, 5, NULL, 'Booking Platform Setup', 'Portfolio Pad · agent verifies', 3, 5, '[{\"id\":\"rule-seed6\",\"trigger\":\"end\",\"label\":\"Keep Open Step — Portfolio Pad Access\"},{\"id\":\"rule-seed7\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 3, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(36, 5, NULL, 'Welcome Seminar', '4 assigned variants · agent verifies', 3, 7, '[{\"id\":\"rule-seed8\",\"trigger\":\"start\",\"label\":\"Send Email — Welcome Seminar\"},{\"id\":\"rule-seed9\",\"trigger\":\"start\",\"label\":\"Send Push Notification — Welcome Seminar\"},{\"id\":\"rule-seed10\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 4, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(37, 5, NULL, 'New Face Orientation', 'Copy + resources', 3, 2, '[{\"id\":\"rule-seed11\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 5, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(38, 5, NULL, 'Development', '3 assigned types + self-tape upload', 3, 30, '[{\"id\":\"rule-seed12\",\"trigger\":\"start\",\"label\":\"Send Email — Development Ready to Start\"},{\"id\":\"rule-seed13\",\"trigger\":\"start\",\"label\":\"Send Push Notification — Development Ready to Start\"},{\"id\":\"rule-seed14\",\"trigger\":\"end\",\"label\":\"Close Development Stage\",\"isDefault\":true}]', 6, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(39, 5, NULL, 'Testing', 'Photographer selection + booking', 3, 14, '[{\"id\":\"rule-seed15\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 7, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(40, 5, NULL, 'Testing Preparation', 'Homework + upload groups', 3, 10, '[{\"id\":\"rule-seed16\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 8, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(41, 5, NULL, 'Images Pending', 'Agent-internal tracking', 3, 5, '[{\"id\":\"rule-seed17\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 9, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(42, 5, NULL, 'At-home Digitals & Videos', 'Upload + agent review', 3, 7, '[{\"id\":\"rule-seed18\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 10, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(43, 5, NULL, 'Booking Orientation', 'Copy + resources', 3, 2, '[{\"id\":\"rule-seed19\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 11, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(44, 5, NULL, 'Casting Platforms', 'Profile creation + verification', 3, 5, '[{\"id\":\"rule-seed20\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 12, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(45, 5, NULL, 'Portfolio Book & Comp Cards', 'Payment + agent approval', 3, 10, '[{\"id\":\"rule-seed21\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 13, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(46, 6, NULL, 'Pending Phase 2', 'Agent-internal gate', 3, 1, '[{\"id\":\"rule-seed22\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 1, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(47, 6, NULL, 'Development Workshop', 'In person · attendance', 3, 10, '[{\"id\":\"rule-seed23\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 2, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(48, 6, NULL, 'Evaluation outcome', 'Routes by evaluation result', NULL, NULL, '[{\"id\":\"rule-seed24\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 3, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(49, 6, NULL, 'Runway Workshop', 'Optional stage · off by default', 3, 7, '[{\"id\":\"rule-seed25\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 4, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(50, 6, NULL, 'Agency/Photographer Digitals', 'Booking + agent review', 3, 14, '[{\"id\":\"rule-seed26\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 5, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(51, 6, NULL, 'Photographer/At-home Digitals', 'Upload + agent review', 3, 7, '[{\"id\":\"rule-seed27\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 6, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(52, 6, NULL, 'Advanced Audition Workshop', 'Optional stage · off by default', 3, 7, '[{\"id\":\"rule-seed28\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 7, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(53, 7, NULL, 'Pending Phase 3', 'Agent-internal gate', 3, 1, '[{\"id\":\"rule-seed29\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 1, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(54, 7, NULL, 'Advanced Audition Workshop', 'In person or virtual', 3, 7, '[{\"id\":\"rule-seed30\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 2, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(55, 7, NULL, 'Continued Testing', 'Photographer selection', 3, 14, '[{\"id\":\"rule-seed31\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 3, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(56, 7, NULL, 'OOT Continued Testing', 'Optional stage · off by default', 3, 14, '[{\"id\":\"rule-seed32\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 4, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(57, 7, NULL, 'Shoot Tracking', 'Agent-internal tracking', 3, 21, '[{\"id\":\"rule-seed33\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 5, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(58, 7, NULL, 'Pending Phase 4', 'Agent-internal gate', 3, 1, '[{\"id\":\"rule-seed34\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 6, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(59, 8, NULL, 'Pending Phase 4', 'Agent-internal gate', 3, 1, '[{\"id\":\"rule-seed35\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 1, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(60, 8, NULL, 'Mock Casting & Evaluation', 'In person or virtual', 3, 21, '[{\"id\":\"rule-seed36\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 2, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(61, 8, NULL, 'Evaluation outcome', 'Routes by evaluation result', NULL, NULL, '[{\"id\":\"rule-seed37\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 3, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(62, 8, NULL, 'Division Placement', 'Agent-internal decision', 3, 5, '[{\"id\":\"rule-seed38\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 4, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(63, 8, NULL, 'Development Complete', 'Copy + resources', 3, 2, '[{\"id\":\"rule-seed39\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 5, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(64, 8, NULL, 'Resource Library', 'Copy + resources', 3, 2, '[{\"id\":\"rule-seed40\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 6, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(65, 9, NULL, 'NDA', 'E-sign + agent approval', 3, 3, '[{\"id\":\"rule-seed1\",\"trigger\":\"start\",\"label\":\"Send Email — NDA Ready to Start\"},{\"id\":\"rule-seed2\",\"trigger\":\"end\",\"label\":\"Keep Open Step — Adult · Sign NDA Document & Submit\"},{\"id\":\"rule-seed3\",\"trigger\":\"end\",\"label\":\"Keep Open Step — Minor · Sign NDA Document & Submit\"},{\"id\":\"rule-seed4\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 1, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(66, 9, NULL, 'Contract', 'E-sign + agent approval', 3, 3, '[{\"id\":\"rule-seed5\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 2, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(67, 9, NULL, 'Booking Platform Setup', 'Portfolio Pad · agent verifies', 3, 5, '[{\"id\":\"rule-seed6\",\"trigger\":\"end\",\"label\":\"Keep Open Step — Portfolio Pad Access\"},{\"id\":\"rule-seed7\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 3, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(68, 9, NULL, 'Welcome Seminar', '4 assigned variants · agent verifies', 3, 7, '[{\"id\":\"rule-seed8\",\"trigger\":\"start\",\"label\":\"Send Email — Welcome Seminar\"},{\"id\":\"rule-seed9\",\"trigger\":\"start\",\"label\":\"Send Push Notification — Welcome Seminar\"},{\"id\":\"rule-seed10\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 4, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(69, 9, NULL, 'New Face Orientation', 'Copy + resources', 3, 2, '[{\"id\":\"rule-seed11\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 5, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(70, 9, NULL, 'Development', '3 assigned types + self-tape upload', 3, 30, '[{\"id\":\"rule-seed12\",\"trigger\":\"start\",\"label\":\"Send Email — Development Ready to Start\"},{\"id\":\"rule-seed13\",\"trigger\":\"start\",\"label\":\"Send Push Notification — Development Ready to Start\"},{\"id\":\"rule-seed14\",\"trigger\":\"end\",\"label\":\"Close Development Stage\",\"isDefault\":true}]', 6, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(71, 10, NULL, 'Pending Phase 2', 'Agent-internal gate', 3, 1, '[{\"id\":\"rule-seed22\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 1, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(72, 10, NULL, 'Development Workshop', 'In person · attendance', 3, 10, '[{\"id\":\"rule-seed23\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 2, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(73, 10, NULL, 'Evaluation outcome', 'Routes by evaluation result', NULL, NULL, '[{\"id\":\"rule-seed24\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 3, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(74, 10, NULL, 'Runway Workshop', 'Optional stage · off by default', 3, 7, '[{\"id\":\"rule-seed25\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 4, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(75, 11, NULL, 'Pending Phase 3', 'Agent-internal gate', 3, 1, '[{\"id\":\"rule-seed29\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 1, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(76, 11, NULL, 'Advanced Audition Workshop', 'In person or virtual', 3, 7, '[{\"id\":\"rule-seed30\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 2, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(77, 11, NULL, 'Continued Testing', 'Photographer selection', 3, 14, '[{\"id\":\"rule-seed31\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 3, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(78, 11, NULL, 'OOT Continued Testing', 'Optional stage · off by default', 3, 14, '[{\"id\":\"rule-seed32\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 4, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(79, 12, NULL, 'NDA', 'E-sign + agent approval', 3, 3, '[{\"id\":\"rule-seed1\",\"trigger\":\"start\",\"label\":\"Send Email — NDA Ready to Start\"},{\"id\":\"rule-seed2\",\"trigger\":\"end\",\"label\":\"Keep Open Step — Adult · Sign NDA Document & Submit\"},{\"id\":\"rule-seed3\",\"trigger\":\"end\",\"label\":\"Keep Open Step — Minor · Sign NDA Document & Submit\"},{\"id\":\"rule-seed4\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 1, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(80, 12, NULL, 'Contract', 'E-sign + agent approval', 3, 3, '[{\"id\":\"rule-seed5\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 2, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(81, 12, NULL, 'Booking Platform Setup', 'Portfolio Pad · agent verifies', 3, 5, '[{\"id\":\"rule-seed6\",\"trigger\":\"end\",\"label\":\"Keep Open Step — Portfolio Pad Access\"},{\"id\":\"rule-seed7\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 3, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(82, 12, NULL, 'Welcome Seminar', '4 assigned variants · agent verifies', 3, 7, '[{\"id\":\"rule-seed8\",\"trigger\":\"start\",\"label\":\"Send Email — Welcome Seminar\"},{\"id\":\"rule-seed9\",\"trigger\":\"start\",\"label\":\"Send Push Notification — Welcome Seminar\"},{\"id\":\"rule-seed10\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 4, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(83, 12, NULL, 'New Face Orientation', 'Copy + resources', 3, 2, '[{\"id\":\"rule-seed11\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 5, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(84, 12, NULL, 'Development', '3 assigned types + self-tape upload', 3, 30, '[{\"id\":\"rule-seed12\",\"trigger\":\"start\",\"label\":\"Send Email — Development Ready to Start\"},{\"id\":\"rule-seed13\",\"trigger\":\"start\",\"label\":\"Send Push Notification — Development Ready to Start\"},{\"id\":\"rule-seed14\",\"trigger\":\"end\",\"label\":\"Close Development Stage\",\"isDefault\":true}]', 6, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(85, 12, NULL, 'Testing', 'Photographer selection + booking', 3, 14, '[{\"id\":\"rule-seed15\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 7, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(86, 13, NULL, 'Pending Phase 2', 'Agent-internal gate', 3, 1, '[{\"id\":\"rule-seed22\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 1, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(87, 13, NULL, 'Development Workshop', 'In person · attendance', 3, 10, '[{\"id\":\"rule-seed23\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 2, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(88, 13, NULL, 'Evaluation outcome', 'Routes by evaluation result', NULL, NULL, '[{\"id\":\"rule-seed24\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 3, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(89, 13, NULL, 'Runway Workshop', 'Optional stage · off by default', 3, 7, '[{\"id\":\"rule-seed25\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 4, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(90, 13, NULL, 'Agency/Photographer Digitals', 'Booking + agent review', 3, 14, '[{\"id\":\"rule-seed26\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 5, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(91, 14, NULL, 'Pending Phase 3', 'Agent-internal gate', 3, 1, '[{\"id\":\"rule-seed29\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 1, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(92, 14, NULL, 'Advanced Audition Workshop', 'In person or virtual', 3, 7, '[{\"id\":\"rule-seed30\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 2, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(93, 14, NULL, 'Continued Testing', 'Photographer selection', 3, 14, '[{\"id\":\"rule-seed31\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 3, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(94, 14, NULL, 'OOT Continued Testing', 'Optional stage · off by default', 3, 14, '[{\"id\":\"rule-seed32\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 4, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(95, 15, NULL, 'Pending Phase 4', 'Agent-internal gate', 3, 1, '[{\"id\":\"rule-seed35\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 1, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(96, 15, NULL, 'Mock Casting & Evaluation', 'In person or virtual', 3, 21, '[{\"id\":\"rule-seed36\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 2, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(97, 15, NULL, 'Evaluation outcome', 'Routes by evaluation result', NULL, NULL, '[{\"id\":\"rule-seed37\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 3, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(98, 16, NULL, 'NDA', 'E-sign + agent approval', 3, 3, '[{\"id\":\"rule-seed1\",\"trigger\":\"start\",\"label\":\"Send Email — NDA Ready to Start\"},{\"id\":\"rule-seed2\",\"trigger\":\"end\",\"label\":\"Keep Open Step — Adult · Sign NDA Document & Submit\"},{\"id\":\"rule-seed3\",\"trigger\":\"end\",\"label\":\"Keep Open Step — Minor · Sign NDA Document & Submit\"},{\"id\":\"rule-seed4\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 1, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(99, 16, NULL, 'Contract', 'E-sign + agent approval', 3, 3, '[{\"id\":\"rule-seed5\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 2, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(100, 16, NULL, 'Booking Platform Setup', 'Portfolio Pad · agent verifies', 3, 5, '[{\"id\":\"rule-seed6\",\"trigger\":\"end\",\"label\":\"Keep Open Step — Portfolio Pad Access\"},{\"id\":\"rule-seed7\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 3, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(101, 16, NULL, 'Welcome Seminar', '4 assigned variants · agent verifies', 3, 7, '[{\"id\":\"rule-seed8\",\"trigger\":\"start\",\"label\":\"Send Email — Welcome Seminar\"},{\"id\":\"rule-seed9\",\"trigger\":\"start\",\"label\":\"Send Push Notification — Welcome Seminar\"},{\"id\":\"rule-seed10\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 4, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(102, 16, NULL, 'New Face Orientation', 'Copy + resources', 3, 2, '[{\"id\":\"rule-seed11\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 5, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(103, 16, NULL, 'Development', '3 assigned types + self-tape upload', 3, 30, '[{\"id\":\"rule-seed12\",\"trigger\":\"start\",\"label\":\"Send Email — Development Ready to Start\"},{\"id\":\"rule-seed13\",\"trigger\":\"start\",\"label\":\"Send Push Notification — Development Ready to Start\"},{\"id\":\"rule-seed14\",\"trigger\":\"end\",\"label\":\"Close Development Stage\",\"isDefault\":true}]', 6, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(104, 16, NULL, 'Testing', 'Photographer selection + booking', 3, 14, '[{\"id\":\"rule-seed15\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 7, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(105, 16, NULL, 'Testing Preparation', 'Homework + upload groups', 3, 10, '[{\"id\":\"rule-seed16\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 8, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(106, 17, NULL, 'Pending Phase 2', 'Agent-internal gate', 3, 1, '[{\"id\":\"rule-seed22\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 1, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(107, 17, NULL, 'Development Workshop', 'In person · attendance', 3, 10, '[{\"id\":\"rule-seed23\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 2, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(108, 17, NULL, 'Evaluation outcome', 'Routes by evaluation result', NULL, NULL, '[{\"id\":\"rule-seed24\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 3, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(109, 17, NULL, 'Runway Workshop', 'Optional stage · off by default', 3, 7, '[{\"id\":\"rule-seed25\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 4, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(110, 17, NULL, 'Agency/Photographer Digitals', 'Booking + agent review', 3, 14, '[{\"id\":\"rule-seed26\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 5, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(111, 17, NULL, 'Photographer/At-home Digitals', 'Upload + agent review', 3, 7, '[{\"id\":\"rule-seed27\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 6, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(112, 18, NULL, 'Pending Phase 3', 'Agent-internal gate', 3, 1, '[{\"id\":\"rule-seed29\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 1, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(113, 18, NULL, 'Advanced Audition Workshop', 'In person or virtual', 3, 7, '[{\"id\":\"rule-seed30\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 2, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(114, 18, NULL, 'Continued Testing', 'Photographer selection', 3, 14, '[{\"id\":\"rule-seed31\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 3, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(115, 18, NULL, 'OOT Continued Testing', 'Optional stage · off by default', 3, 14, '[{\"id\":\"rule-seed32\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 4, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(116, 18, NULL, 'Shoot Tracking', 'Agent-internal tracking', 3, 21, '[{\"id\":\"rule-seed33\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 5, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(117, 19, NULL, 'Pending Phase 4', 'Agent-internal gate', 3, 1, '[{\"id\":\"rule-seed35\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 1, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(118, 19, NULL, 'Mock Casting & Evaluation', 'In person or virtual', 3, 21, '[{\"id\":\"rule-seed36\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 2, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(119, 19, NULL, 'Evaluation outcome', 'Routes by evaluation result', NULL, NULL, '[{\"id\":\"rule-seed37\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 3, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(120, 20, NULL, 'NDA', 'E-sign + agent approval', 3, 3, '[{\"id\":\"rule-seed1\",\"trigger\":\"start\",\"label\":\"Send Email — NDA Ready to Start\"},{\"id\":\"rule-seed2\",\"trigger\":\"end\",\"label\":\"Keep Open Step — Adult · Sign NDA Document & Submit\"},{\"id\":\"rule-seed3\",\"trigger\":\"end\",\"label\":\"Keep Open Step — Minor · Sign NDA Document & Submit\"},{\"id\":\"rule-seed4\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 1, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(121, 20, NULL, 'Contract', 'E-sign + agent approval', 3, 3, '[{\"id\":\"rule-seed5\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 2, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(122, 20, NULL, 'Booking Platform Setup', 'Portfolio Pad · agent verifies', 3, 5, '[{\"id\":\"rule-seed6\",\"trigger\":\"end\",\"label\":\"Keep Open Step — Portfolio Pad Access\"},{\"id\":\"rule-seed7\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 3, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(123, 20, NULL, 'Welcome Seminar', '4 assigned variants · agent verifies', 3, 7, '[{\"id\":\"rule-seed8\",\"trigger\":\"start\",\"label\":\"Send Email — Welcome Seminar\"},{\"id\":\"rule-seed9\",\"trigger\":\"start\",\"label\":\"Send Push Notification — Welcome Seminar\"},{\"id\":\"rule-seed10\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 4, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(124, 21, NULL, 'Pending Phase 2', 'Agent-internal gate', 3, 1, '[{\"id\":\"rule-seed22\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 1, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(125, 21, NULL, 'Development Workshop', 'In person · attendance', 3, 10, '[{\"id\":\"rule-seed23\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 2, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(126, 21, NULL, 'Evaluation outcome', 'Routes by evaluation result', NULL, NULL, '[{\"id\":\"rule-seed24\",\"trigger\":\"end\",\"label\":\"Open Stage — Next Stage\",\"isDefault\":true}]', 3, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(127, 1, 1, 'Adult', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(128, 1, 1, 'Minor', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(129, 1, 4, 'Welcome Seminar', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(130, 1, 4, 'K&T', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(131, 1, 4, 'Commercial/Lifestyle', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(132, 1, 4, 'OOT', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(133, 1, 6, 'NF, M2, D2 — in person', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(134, 1, 6, 'Other divisions & teens 13+', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(135, 1, 6, 'OOT — virtual', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(136, 5, 33, 'Adult', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(137, 5, 33, 'Minor', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(138, 5, 36, 'Welcome Seminar', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(139, 5, 36, 'K&T', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(140, 5, 36, 'Commercial/Lifestyle', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(141, 5, 36, 'OOT', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(142, 5, 38, 'NF, M2, D2 — in person', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(143, 5, 38, 'Other divisions & teens 13+', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(144, 5, 38, 'OOT — virtual', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(145, 9, 65, 'Adult', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(146, 9, 65, 'Minor', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(147, 9, 68, 'Welcome Seminar', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(148, 9, 68, 'K&T', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(149, 9, 68, 'Commercial/Lifestyle', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(150, 9, 68, 'OOT', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(151, 9, 70, 'NF, M2, D2 — in person', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(152, 9, 70, 'Other divisions & teens 13+', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(153, 9, 70, 'OOT — virtual', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(154, 12, 79, 'Adult', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(155, 12, 79, 'Minor', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(156, 12, 82, 'Welcome Seminar', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(157, 12, 82, 'K&T', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(158, 12, 82, 'Commercial/Lifestyle', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(159, 12, 82, 'OOT', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(160, 12, 84, 'NF, M2, D2 — in person', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(161, 12, 84, 'Other divisions & teens 13+', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(162, 12, 84, 'OOT — virtual', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(163, 16, 98, 'Adult', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(164, 16, 98, 'Minor', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(165, 16, 101, 'Welcome Seminar', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(166, 16, 101, 'K&T', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(167, 16, 101, 'Commercial/Lifestyle', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(168, 16, 101, 'OOT', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(169, 16, 103, 'NF, M2, D2 — in person', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(170, 16, 103, 'Other divisions & teens 13+', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(171, 16, 103, 'OOT — virtual', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(172, 20, 120, 'Adult', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(173, 20, 120, 'Minor', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(174, 20, 123, 'Welcome Seminar', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(175, 20, 123, 'K&T', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(176, 20, 123, 'Commercial/Lifestyle', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(177, 20, 123, 'OOT', NULL, NULL, NULL, NULL, 0, '2026-08-25 05:10:21', '2026-08-25 05:10:21');

-- --------------------------------------------------------

--
-- Table structure for table `tbl_users`
--

CREATE TABLE `tbl_users` (
  `id` int(10) UNSIGNED NOT NULL,
  `type` enum('admin','agent') NOT NULL DEFAULT 'agent',
  `first_name` varchar(255) NOT NULL,
  `last_name` varchar(255) NOT NULL,
  `email` varchar(255) DEFAULT NULL,
  `password` varchar(255) DEFAULT NULL,
  `profile_photo` text DEFAULT NULL,
  `division_id` int(10) UNSIGNED DEFAULT NULL,
  `duty_id` int(10) UNSIGNED DEFAULT NULL,
  `agency_number` varchar(255) DEFAULT NULL,
  `phone_number` varchar(255) DEFAULT NULL,
  `instagram` varchar(255) DEFAULT NULL,
  `tiktok` varchar(255) DEFAULT NULL,
  `bio` text DEFAULT NULL,
  `calendly_link` varchar(255) DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  `calendly_connected` tinyint(1) NOT NULL DEFAULT 0,
  `calendly_scheduling_url` varchar(255) DEFAULT NULL,
  `calendly_user_uri` varchar(255) DEFAULT NULL,
  `calendly_access_token` text DEFAULT NULL,
  `calendly_refresh_token` text DEFAULT NULL,
  `calendly_token_expires_at` datetime DEFAULT NULL,
  `calendly_email` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `tbl_users`
--

INSERT INTO `tbl_users` (`id`, `type`, `first_name`, `last_name`, `email`, `password`, `profile_photo`, `division_id`, `duty_id`, `agency_number`, `phone_number`, `instagram`, `tiktok`, `bio`, `calendly_link`, `created_at`, `updated_at`, `calendly_connected`, `calendly_scheduling_url`, `calendly_user_uri`, `calendly_access_token`, `calendly_refresh_token`, `calendly_token_expires_at`, `calendly_email`) VALUES
(1, 'admin', 'Dd', 'James', 'admin@wilhelminarm.com', '$2b$10$fWs7ZSbQhXgMDMtx9IZ1BOumX6iPeOm64JO1aISccaNu3wTvAfSxW', NULL, 1, 2, NULL, NULL, NULL, NULL, NULL, NULL, '2026-08-21 06:21:19', '2026-08-26 11:52:24', 1, 'https://calendly.com/testuserdd123', 'https://api.calendly.com/users/simulated-1', 'simulated_access_token_1787741976313', 'simulated_refresh_token_1787741976313', '2026-09-25 10:59:36', 'admin@wilhelminarm.com'),
(3, 'agent', 'Dd', 'James', 'programmer111.dynamicdreamz@gmail.com', '$2b$10$Y1ORUt4d./5/lsdtcXoIAumjqjwI49iUMWIgY658aTCIGlOEq/xIm', NULL, 1, 2, NULL, NULL, NULL, NULL, NULL, NULL, '2026-08-24 04:18:36', '2026-08-26 11:52:24', 1, 'https://calendly.com/testuserdd123', 'https://api.calendly.com/users/simulated-3', NULL, NULL, NULL, 'programmer111.dynamicdreamz@gmail.com'),
(4, 'agent', 'Dd', 'James', 'programmer92.dynamicdreamz@gmail.com', '$2b$10$N6TY3QOSn86UBPgtdLYV6OLmpmRX2XF9pKG0wH/Mx8m3z2UabrudC', NULL, 1, 2, NULL, NULL, NULL, NULL, NULL, NULL, '2026-08-25 13:00:00', '2026-08-26 11:52:24', 1, 'https://calendly.com/testuserdd123', 'https://api.calendly.com/users/simulated-4', NULL, NULL, NULL, 'programmer92.dynamicdreamz@gmail.com');

-- --------------------------------------------------------

--
-- Table structure for table `tbl_workflows`
--

CREATE TABLE `tbl_workflows` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `status` enum('default','published') NOT NULL DEFAULT 'default',
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `tbl_workflows`
--

INSERT INTO `tbl_workflows` (`id`, `name`, `description`, `status`, `created_at`, `updated_at`) VALUES
(1, 'New Faces development v1.5', 'Duplicated from v1.4 · edit freely until you publish', 'default', '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(2, 'New Faces development v1.4', 'Live — the version 148 talent are currently running on', 'published', '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(3, 'Talent division v1.1', 'Live — 26 talent', 'published', '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(4, 'Kids & Teens v1.0', 'Live — 31 talent', 'published', '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(5, 'Out-of-town development v1.2', 'Live — 18 talent · virtual seminars and workshops', 'published', '2026-08-25 05:10:21', '2026-08-25 05:10:21'),
(6, 'Returning talent refresh v0.3', 'Never published', 'default', '2026-08-25 05:10:21', '2026-08-25 05:10:21');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `sequelize_meta`
--
ALTER TABLE `sequelize_meta`
  ADD PRIMARY KEY (`name`),
  ADD UNIQUE KEY `name` (`name`);

--
-- Indexes for table `tbl_agency_details`
--
ALTER TABLE `tbl_agency_details`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `tbl_agent_types`
--
ALTER TABLE `tbl_agent_types`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `tbl_documents`
--
ALTER TABLE `tbl_documents`
  ADD PRIMARY KEY (`id`),
  ADD KEY `tbl_documents_parent_id` (`parent_id`);

--
-- Indexes for table `tbl_email_templates`
--
ALTER TABLE `tbl_email_templates`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `tbl_meetings`
--
ALTER TABLE `tbl_meetings`
  ADD PRIMARY KEY (`id`),
  ADD KEY `agent_id` (`agent_id`);

--
-- Indexes for table `tbl_phases`
--
ALTER TABLE `tbl_phases`
  ADD PRIMARY KEY (`id`),
  ADD KEY `workflow_id` (`workflow_id`);

--
-- Indexes for table `tbl_photographers`
--
ALTER TABLE `tbl_photographers`
  ADD PRIMARY KEY (`id`),
  ADD KEY `photographer_style_id` (`photographer_style_id`);

--
-- Indexes for table `tbl_photographer_galleries`
--
ALTER TABLE `tbl_photographer_galleries`
  ADD PRIMARY KEY (`id`),
  ADD KEY `photographer_id` (`photographer_id`);

--
-- Indexes for table `tbl_photographer_packages`
--
ALTER TABLE `tbl_photographer_packages`
  ADD PRIMARY KEY (`id`),
  ADD KEY `photographer_id` (`photographer_id`);

--
-- Indexes for table `tbl_photographer_styles`
--
ALTER TABLE `tbl_photographer_styles`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `tbl_stages`
--
ALTER TABLE `tbl_stages`
  ADD PRIMARY KEY (`id`),
  ADD KEY `phase_id` (`phase_id`),
  ADD KEY `parent_id` (`parent_id`),
  ADD KEY `tbl_stages_agent_id_foreign_idx` (`agent_id`);

--
-- Indexes for table `tbl_users`
--
ALTER TABLE `tbl_users`
  ADD PRIMARY KEY (`id`),
  ADD KEY `division_id` (`division_id`),
  ADD KEY `duty_id` (`duty_id`);

--
-- Indexes for table `tbl_workflows`
--
ALTER TABLE `tbl_workflows`
  ADD PRIMARY KEY (`id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `tbl_agency_details`
--
ALTER TABLE `tbl_agency_details`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `tbl_agent_types`
--
ALTER TABLE `tbl_agent_types`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `tbl_documents`
--
ALTER TABLE `tbl_documents`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `tbl_email_templates`
--
ALTER TABLE `tbl_email_templates`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `tbl_meetings`
--
ALTER TABLE `tbl_meetings`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `tbl_phases`
--
ALTER TABLE `tbl_phases`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=22;

--
-- AUTO_INCREMENT for table `tbl_photographers`
--
ALTER TABLE `tbl_photographers`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `tbl_photographer_galleries`
--
ALTER TABLE `tbl_photographer_galleries`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `tbl_photographer_packages`
--
ALTER TABLE `tbl_photographer_packages`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `tbl_photographer_styles`
--
ALTER TABLE `tbl_photographer_styles`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `tbl_stages`
--
ALTER TABLE `tbl_stages`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=178;

--
-- AUTO_INCREMENT for table `tbl_users`
--
ALTER TABLE `tbl_users`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `tbl_workflows`
--
ALTER TABLE `tbl_workflows`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `tbl_meetings`
--
ALTER TABLE `tbl_meetings`
  ADD CONSTRAINT `tbl_meetings_ibfk_1` FOREIGN KEY (`agent_id`) REFERENCES `tbl_users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Constraints for table `tbl_phases`
--
ALTER TABLE `tbl_phases`
  ADD CONSTRAINT `tbl_phases_ibfk_1` FOREIGN KEY (`workflow_id`) REFERENCES `tbl_workflows` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `tbl_photographers`
--
ALTER TABLE `tbl_photographers`
  ADD CONSTRAINT `tbl_photographers_ibfk_1` FOREIGN KEY (`photographer_style_id`) REFERENCES `tbl_photographer_styles` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Constraints for table `tbl_photographer_galleries`
--
ALTER TABLE `tbl_photographer_galleries`
  ADD CONSTRAINT `tbl_photographer_galleries_ibfk_1` FOREIGN KEY (`photographer_id`) REFERENCES `tbl_photographers` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `tbl_photographer_packages`
--
ALTER TABLE `tbl_photographer_packages`
  ADD CONSTRAINT `tbl_photographer_packages_ibfk_1` FOREIGN KEY (`photographer_id`) REFERENCES `tbl_photographers` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `tbl_stages`
--
ALTER TABLE `tbl_stages`
  ADD CONSTRAINT `tbl_stages_agent_id_foreign_idx` FOREIGN KEY (`agent_id`) REFERENCES `tbl_users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `tbl_stages_ibfk_1` FOREIGN KEY (`phase_id`) REFERENCES `tbl_phases` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `tbl_stages_ibfk_2` FOREIGN KEY (`parent_id`) REFERENCES `tbl_stages` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `tbl_users`
--
ALTER TABLE `tbl_users`
  ADD CONSTRAINT `tbl_users_ibfk_1` FOREIGN KEY (`division_id`) REFERENCES `tbl_agent_types` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `tbl_users_ibfk_2` FOREIGN KEY (`duty_id`) REFERENCES `tbl_agent_types` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
