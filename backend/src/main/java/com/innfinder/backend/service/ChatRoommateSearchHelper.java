package com.innfinder.backend.service;

import com.innfinder.backend.dto.chat.ChatRequest;
import com.innfinder.backend.dto.chat.ChatResponse;
import com.innfinder.backend.dto.chat.SearchCriteria;
import com.innfinder.backend.dto.room.AmenityResponse;
import com.innfinder.backend.dto.room.CategoryResponse;
import com.innfinder.backend.dto.roommate.RoommateDtos;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Tìm kiếm và lọc bài đăng tìm người ở ghép cho Chatbot InnAi theo vị trí, giá, điện nước,
 * loại phòng, số người, tiện ích, giới tính và thói quen sinh hoạt, đồng thời loại trừ bài của chủ trọ bị xử phạt.
 */
final class ChatRoommateSearchHelper {

    private static final double NEARBY_RADIUS_KM = 15.0;
    private static final Pattern LOCATION_PHRASE_PATTERN = Pattern.compile(
            "(?:^|\\s)(?:khu vuc|o|tai|quan|q\\.?|huyen|phuong|duong|thanh pho|tp\\.?|(?<!gioi\\s)tinh)\\s+([^,;.!?]+)",
            Pattern.CASE_INSENSITIVE);
    private static final Pattern LOCATION_TRAILING_STOP_PATTERN = Pattern.compile(
            "\\s+(?:gia|duoi|tren|tu|tam|khoang|re|co|khong|ko|kh\\b|dien|nuoc|cho|o ghep|ghep phong|khep kin|phong tro|chung cu|ccmn|studio|ky tuc xa|ki tuc xa|ktx|sleepbox|nguyen can|can ho|yen tinh|sach se|gon gang|sinh vien|di lam|gio giac|nau an|thu cung|hut thuoc|gioi tinh|uu tien|tuyen nam|tuyen nu|cho nam|cho nu|ban nam|ban nu|chi nam|chi nu|\\d+\\s*(?:tr|trieu|k|nghin|nguoi|cho|slot|m2|m²)).*$",
            Pattern.CASE_INSENSITIVE);
    private static final Pattern ROOMMATE_MARKER_STRIP_PATTERN = Pattern.compile(
            "\\b(?:tim\\s+ban\\s+o\\s+ghep|ban\\s+o\\s+ghep|nguoi\\s+o\\s+ghep|ban\\s+cung\\s+phong|o\\s+ghep|ghep\\s+phong|roommate|khong\\s+yeu\\s+cau\\s+gioi\\s+tinh|khong\\s+phan\\s+biet\\s+gioi\\s+tinh|gioi\\s+tinh(?:\\s+(?:nam|nu))?)\\b",
            Pattern.CASE_INSENSITIVE);

    private static final List<List<String>> AMENITY_SYNONYM_GROUPS = List.of(
            List.of("may lanh", "dieu hoa"),
            List.of("wifi", "wi fi", "mang", "internet"),
            List.of("gac lung", "co gac", "gac xep"),
            List.of("ve sinh rieng", "wc rieng", "toilet rieng", "nha ve sinh rieng"),
            List.of("thu cung", "pet", "nuoi cho", "nuoi meo"),
            List.of("bai xe", "gui xe", "de xe", "cho de xe", "nha xe"),
            List.of("may giat", "giat do"),
            List.of("tu lanh"),
            List.of("ban cong", "cua so thoang"),
            List.of("thang may"),
            List.of("nha bep", "ke bep", "bep rieng", "nau an"),
            List.of("noi that", "full noi that", "tu quan ao", "giuong nem"),
            List.of("nong lanh", "binh nong lanh", "may nuoc nong"),
            List.of("bao ve", "an ninh", "camera", "khoa van tay"));

    record HabitRule(String label, List<String> promptTriggers, List<String> postMatches, boolean excludeNegated) {}

    private static final List<HabitRule> HABIT_RULES = List.of(
            new HabitRule(
                    "Không hút thuốc",
                    List.of("khong hut thuoc", "ko hut thuoc", "k hut thuoc", "khong thuoc la", "khong khoi thuoc"),
                    List.of("khong hut thuoc", "ko hut thuoc", "khong thuoc la", "khong khoi thuoc"),
                    false),
            new HabitRule(
                    "Giờ giấc tự do",
                    List.of("gio giac tu do", "tu do gio giac", "khong chung chu", "ve muon", "ve tre"),
                    List.of("gio giac tu do", "tu do gio giac", "gio giac thoai mai", "khong chung chu", "ve muon", "ve tre"),
                    false),
            new HabitRule(
                    "Sinh viên",
                    List.of("sinh vien", "sv"),
                    List.of("sinh vien", "sv"),
                    false),
            new HabitRule(
                    "Người đi làm",
                    List.of("nguoi di lam", "di lam", "van phong", "nhan vien"),
                    List.of("nguoi di lam", "di lam", "van phong", "nhan vien"),
                    false),
            new HabitRule(
                    "Sạch sẽ, gọn gàng",
                    List.of("sach se", "gon gang", "ngan nap", "o sach"),
                    List.of("sach se", "gon gang", "ngan nap", "o sach"),
                    false),
            new HabitRule(
                    "Nấu ăn chung",
                    List.of("nau an chung", "nau an", "an chung", "bep chung"),
                    List.of("nau an chung", "nau an", "an chung", "bep chung"),
                    false),
            new HabitRule(
                    "Yên tĩnh",
                    List.of("yen tinh", "khong on ao", "it on", "khong tu tap"),
                    List.of("yen tinh", "khong on ao", "it on", "khong tu tap", "gio giac nghiem"),
                    false),
            new HabitRule(
                    "Không thú cưng",
                    List.of("khong thu cung", "ko thu cung", "k thu cung", "khong nuoi thu cung",
                            "ko nuoi thu cung", "khong nuoi pet", "ko nuoi pet", "khong nuoi cho", "khong nuoi meo"),
                    List.of("khong thu cung", "ko thu cung", "khong nuoi thu cung", "khong nuoi pet",
                            "khong nuoi cho", "khong nuoi meo"),
                    false),
            new HabitRule(
                    "Cho nuôi thú cưng",
                    List.of("cho nuoi thu cung", "nuoi thu cung", "co thu cung", "nuoi meo", "nuoi cho", "nuoi pet"),
                    List.of("cho nuoi thu cung", "nuoi thu cung", "duoc nuoi thu cung", "nuoi meo", "nuoi cho", "nuoi pet"),
                    true),
            new HabitRule(
                    "Ngủ sớm",
                    List.of("ngu som"),
                    List.of("ngu som"),
                    false),
            new HabitRule(
                    "Thức khuya",
                    List.of("thuc khuya", "cu dem"),
                    List.of("thuc khuya", "cu dem"),
                    false),
            new HabitRule(
                    "Hòa đồng",
                    List.of("hoa dong", "than thien", "vui ve"),
                    List.of("hoa dong", "than thien", "vui ve"),
                    false)
    );

    private static final Set<String> LOCATION_FALSE_POSITIVES = Set.of(
            "ghep", "day", "toi", "minh", "nha", "phong", "gia", "re", "co", "khong", "thoi quen");

    private record ScoredPost(RoommateDtos.Post post, double score, double distanceKm) {}

    private ChatRoommateSearchHelper() {}

    static boolean isRoommateSearchQuery(String message) {
        if (message == null || message.isBlank()) return false;
        String norm = normalizePhrase(message);
        boolean mentionsRoommate = containsPhrase(norm, "o ghep")
                || containsPhrase(norm, "ghep phong")
                || containsPhrase(norm, "ban o ghep")
                || containsPhrase(norm, "nguoi o ghep")
                || containsPhrase(norm, "ban cung phong")
                || containsPhrase(norm, "roommate");
        if (!mentionsRoommate) return false;

        boolean adviceOnly = containsPhrase(norm, "kinh nghiem o ghep")
                || containsPhrase(norm, "luu y khi o ghep")
                || containsPhrase(norm, "co nen o ghep")
                || containsPhrase(norm, "o ghep la gi")
                || containsPhrase(norm, "cach dang bai o ghep")
                || containsPhrase(norm, "quy trinh o ghep");
        return !adviceOnly;
    }

    static List<HabitRule> extractRequestedHabits(String normalizedMsg) {
        List<HabitRule> matched = new ArrayList<>();
        for (HabitRule rule : HABIT_RULES) {
            boolean hit = rule.promptTriggers().stream().anyMatch(trigger -> {
                if (!containsPhrase(normalizedMsg, trigger)) return false;
                if (rule.excludeNegated()) {
                    return !containsPhrase(normalizedMsg, "khong " + trigger)
                            && !containsPhrase(normalizedMsg, "ko " + trigger)
                            && !containsPhrase(normalizedMsg, "k " + trigger);
                }
                return true;
            });
            if (hit) matched.add(rule);
        }
        return matched;
    }

    static String extractGenderPreference(String normalizedMsg) {
        if (containsPhrase(normalizedMsg, "khong yeu cau gioi tinh")
                || containsPhrase(normalizedMsg, "khong phan biet gioi tinh")
                || containsPhrase(normalizedMsg, "nam nu deu duoc")
                || containsPhrase(normalizedMsg, "nam hay nu deu duoc")
                || containsPhrase(normalizedMsg, "khong gioi han gioi tinh")) {
            return "KHONG_YEU_CAU";
        }
        if (containsPhrase(normalizedMsg, "uu tien nu")
                || containsPhrase(normalizedMsg, "o ghep nu")
                || containsPhrase(normalizedMsg, "nu o ghep")
                || containsPhrase(normalizedMsg, "tim nu")
                || containsPhrase(normalizedMsg, "ban nu")
                || containsPhrase(normalizedMsg, "cho nu")
                || containsPhrase(normalizedMsg, "con gai")
                || containsPhrase(normalizedMsg, "gioi tinh nu")
                || containsPhrase(normalizedMsg, "tuyen nu")
                || containsPhrase(normalizedMsg, "chi nu")
                || containsPhrase(normalizedMsg, "sinh vien nu")
                || containsPhrase(normalizedMsg, "phong nu")
                || containsPhrase(normalizedMsg, "voi nu")
                || containsPhrase(normalizedMsg, "nguoi nu")
                || containsPhrase(normalizedMsg, "cung nu")
                || containsPhrase(normalizedMsg, "ghep nu")
                || containsPhrase(normalizedMsg, "ban gai")) {
            return "NU";
        }
        if (containsPhrase(normalizedMsg, "uu tien nam")
                || containsPhrase(normalizedMsg, "o ghep nam")
                || containsPhrase(normalizedMsg, "nam o ghep")
                || containsPhrase(normalizedMsg, "tim nam")
                || containsPhrase(normalizedMsg, "ban nam")
                || containsPhrase(normalizedMsg, "cho nam")
                || containsPhrase(normalizedMsg, "con trai")
                || containsPhrase(normalizedMsg, "gioi tinh nam")
                || containsPhrase(normalizedMsg, "tuyen nam")
                || containsPhrase(normalizedMsg, "chi nam")
                || containsPhrase(normalizedMsg, "sinh vien nam")
                || containsPhrase(normalizedMsg, "phong nam")
                || containsPhrase(normalizedMsg, "voi nam")
                || containsPhrase(normalizedMsg, "nguoi nam")
                || containsPhrase(normalizedMsg, "cung nam")
                || containsPhrase(normalizedMsg, "ghep nam")) {
            return "NAM";
        }
        return null;
    }

    static String extractLocationPhrase(String message) {
        if (message == null || message.isBlank()) return null;
        if (ChatService.isNearbyLocationQuery(message)) return null;
        String norm = ROOMMATE_MARKER_STRIP_PATTERN.matcher(normalizePhrase(message))
                .replaceAll(" ")
                .replaceAll("\\s+", " ")
                .trim();
        Matcher m = LOCATION_PHRASE_PATTERN.matcher(norm);
        while (m.find()) {
            String candidate = LOCATION_TRAILING_STOP_PATTERN.matcher(m.group(1)).replaceAll("").trim();
            if (candidate.length() < 2 || LOCATION_FALSE_POSITIVES.contains(candidate)) continue;
            if (candidate.startsWith("ghep")) continue;
            return candidate;
        }
        return null;
    }

    static ChatResponse searchRoommates(
            ChatRequest request,
            SearchCriteria baseCriteria,
            RoommateService roommateService,
            RoomDiscoveryService discovery,
            CategoryService categories,
            int limit) {
        if (roommateService == null) {
            return new ChatResponse(
                    "Tính năng tìm bài ở ghép hiện chưa sẵn sàng. Bạn có thể mở mục Tìm người ở ghép trên thanh điều hướng nhé.",
                    List.of(), null, baseCriteria, List.of("Tìm phòng dưới 3 triệu"), "FILTERED", List.of());
        }

        List<RoommateDtos.Post> openPosts;
        try {
            openPosts = roommateService.list(null, null, null, 200, null).items();
        } catch (Exception ex) {
            return new ChatResponse(
                    "Hiện chưa thể tải danh sách bài tìm người ở ghép. Bạn thử lại sau ít phút nhé.",
                    List.of(), null, baseCriteria, List.of("Tìm phòng dưới 3 triệu"), "FILTERED", List.of());
        }

        String rawMessage = request.message() == null ? "" : request.message();
        String normMsg = normalizePhrase(rawMessage);

        List<HabitRule> requestedHabits = extractRequestedHabits(normMsg);
        String requestedGender = extractGenderPreference(normMsg);
        String extractedLocation = baseCriteria != null && baseCriteria.location() != null && !baseCriteria.location().isBlank()
                ? normalizePhrase(baseCriteria.location())
                : extractLocationPhrase(rawMessage);

        CategoryResponse matchedCategory = resolveCategory(baseCriteria, categories);
        List<AmenityResponse> requestedAmenities = resolveAmenities(baseCriteria, categories);

        boolean hasTargetCoords = request.targetLat() != null && request.targetLng() != null;
        boolean hasUserNearby = !hasTargetCoords
                && ChatService.isNearbyLocationQuery(rawMessage)
                && request.userLat() != null && request.userLng() != null;
        Double centerLat = hasTargetCoords ? request.targetLat() : (hasUserNearby ? request.userLat() : null);
        Double centerLng = hasTargetCoords ? request.targetLng() : (hasUserNearby ? request.userLng() : null);

        List<String> linkedRoomIds = openPosts.stream()
                .map(RoommateDtos.Post::maPhongTro)
                .filter(id -> id != null && !id.isBlank())
                .distinct()
                .toList();
        Map<String, RoomDiscoveryService.RoommateLinkedRoom> linkedRooms = linkedRoomIds.isEmpty()
                ? Map.of()
                : discovery.findLinkedRoomsForRoommates(linkedRoomIds);

        List<ScoredPost> candidates = new ArrayList<>();
        for (RoommateDtos.Post post : openPosts) {
            if (post == null || !"DANG_TIM".equals(post.trangThai())) continue;
            long remaining = Math.max(0, post.soNguoiCanTim() - post.soSlotDaDuyet());
            if (remaining <= 0) continue;

            RoomDiscoveryService.RoommateLinkedRoom linked = post.maPhongTro() == null
                    ? null : linkedRooms.get(post.maPhongTro());
            // Bắt buộc ẩn bài ở ghép liên kết tới phòng của chủ trọ đang bị xử phạt / khóa / hủy
            if (linked != null && linked.landlordPenalized()) {
                continue;
            }

            // 1. Vị trí / Khoảng cách 15km
            double distanceKm = Double.MAX_VALUE;
            if (centerLat != null && centerLng != null) {
                if (post.viDo() == null || post.kinhDo() == null) continue;
                distanceKm = distanceKm(centerLat, centerLng, post.viDo(), post.kinhDo());
                if (distanceKm > NEARBY_RADIUS_KM) continue;
            } else if (extractedLocation != null && !extractedLocation.isBlank()) {
                String locHaystack = normalizePhrase(
                        Objects.toString(post.khuVuc(), "") + " " + (linked == null ? "" : Objects.toString(linked.diaChi(), "")));
                if (!matchesLocationTokens(locHaystack, extractedLocation)) continue;
            }

            // 2. Giá ở ghép (chiPhiMoiNguoi)
            if (baseCriteria != null) {
                if (baseCriteria.minPrice() != null && post.chiPhiMoiNguoi() < baseCriteria.minPrice()) continue;
                if (baseCriteria.maxPrice() != null && baseCriteria.maxPrice() > 0 && post.chiPhiMoiNguoi() > baseCriteria.maxPrice()) continue;
            }

            // 3. Giá điện / Giá nước (lấy trên bài ở ghép, fallback phòng liên kết)
            Long elec = post.giaDien() != null ? post.giaDien() : (linked == null ? null : linked.giaDien());
            Long water = post.giaNuoc() != null ? post.giaNuoc() : (linked == null ? null : linked.giaNuoc());
            Boolean waterByPerson = post.giaNuocTheoNguoi() != null
                    ? post.giaNuocTheoNguoi() : (linked == null ? null : linked.nuocTheoNguoi());
            if (!matchesUtilityCriteria(baseCriteria, elec, water, waterByPerson)) continue;

            // 4. Số người / Số slot cần tìm
            if (baseCriteria != null && baseCriteria.capacity() != null && baseCriteria.capacity() > 0) {
                int needed = baseCriteria.capacity();
                boolean enoughSlots = remaining >= needed || post.soNguoiCanTim() >= needed;
                boolean enoughRoomCap = linked != null && linked.soNguoi() != null && linked.soNguoi() >= needed;
                if (!enoughSlots && !enoughRoomCap) continue;
            }

            // 5. Loại phòng trọ
            if (matchedCategory != null && !matchesCategory(post, linked, matchedCategory)) {
                continue;
            }

            // 6. Tiện ích
            String postText = buildPostSearchText(post, linked);
            if (!requestedAmenities.isEmpty() && !matchesAllAmenities(linked, postText, requestedAmenities)) {
                continue;
            }

            // 7. Giới tính ưu tiên
            if (requestedGender != null) {
                if ("KHONG_YEU_CAU".equals(requestedGender)) {
                    if (post.gioiTinhUuTien() != null && !"KHONG_YEU_CAU".equals(post.gioiTinhUuTien())) {
                        continue;
                    }
                } else if (post.gioiTinhUuTien() != null
                        && !"KHONG_YEU_CAU".equals(post.gioiTinhUuTien())
                        && !requestedGender.equals(post.gioiTinhUuTien())) {
                    continue;
                }
            }

            // 8. Thói quen sinh hoạt (đối chiếu tiêu chí + mô tả)
            if (!requestedHabits.isEmpty() && !matchesAllHabits(postText, requestedHabits)) {
                continue;
            }

            double score = computeScore(post, linked, postText, normMsg, requestedGender, requestedHabits, distanceKm);
            candidates.add(new ScoredPost(post, score, distanceKm));
        }

        String sort = baseCriteria == null ? null : baseCriteria.sort();
        Comparator<ScoredPost> comparator = buildComparator(sort, centerLat != null && centerLng != null);
        List<RoommateDtos.Post> matched = candidates.stream()
                .sorted(comparator)
                .limit(Math.clamp(limit, 1, 10))
                .map(ScoredPost::post)
                .toList();

        if (matched.isEmpty()) {
            String emptyReply = "Mình chưa tìm thấy bài ở ghép nào khớp toàn bộ tiêu chí bạn yêu cầu. Bạn thử nới mức giá, đổi khu vực hoặc giảm bớt điều kiện thói quen/tiện ích xem nhé!";
            return new ChatResponse(emptyReply, List.of(), null, baseCriteria,
                    List.of("Tìm phòng ở ghép dưới 3 triệu", "Tìm phòng dưới 3 triệu"), "FILTERED", List.of());
        }

        List<String> noteParts = new ArrayList<>();
        if (requestedGender != null) {
            noteParts.add(switch (requestedGender) {
                case "NAM" -> "giới tính: ưu tiên Nam";
                case "NU" -> "giới tính: ưu tiên Nữ";
                case "KHONG_YEU_CAU" -> "không yêu cầu giới tính";
                default -> "";
            });
        }
        if (!requestedHabits.isEmpty()) {
            noteParts.add("thói quen: " + requestedHabits.stream().map(HabitRule::label)
                    .collect(java.util.stream.Collectors.joining(", ")));
        }
        noteParts.removeIf(String::isBlank);
        String criteriaNote = noteParts.isEmpty() ? "" : " (" + String.join("; ", noteParts) + ")";
        String reply = "Mình tìm thấy " + matched.size() + " bài tìm bạn ở ghép phù hợp" + criteriaNote
                + ". Bạn có thể bấm vào từng thẻ để xem chi tiết phòng, chi phí và gửi đơn xin ở ghép nhé!";
        return new ChatResponse(reply, List.of(), null, baseCriteria,
                List.of("Tìm bài ở ghép giá rẻ hơn", "Tìm phòng trọ thông thường dưới 3 triệu"),
                "FILTERED", matched);
    }

    private static CategoryResponse resolveCategory(SearchCriteria criteria, CategoryService categories) {
        if (criteria == null || criteria.categoryId() == null || categories == null) return null;
        CategoryResponse found = categories.getAllRoomTypes().stream()
                .filter(c -> criteria.categoryId().equals(c.getMaLpt()))
                .findFirst().orElse(null);
        if (found == null) return null;
        String norm = normalizePhrase(found.getTenLoaiPhongTro());
        return norm.contains("o ghep") ? null : found;
    }

    private static List<AmenityResponse> resolveAmenities(SearchCriteria criteria, CategoryService categories) {
        if (criteria == null || criteria.amenityIds() == null || criteria.amenityIds().isEmpty() || categories == null) {
            return List.of();
        }
        Set<String> wanted = Set.copyOf(criteria.amenityIds());
        return categories.getAllAmenities().stream()
                .filter(a -> wanted.contains(a.getMaTienIch()))
                .toList();
    }

    private static boolean matchesCategory(
            RoommateDtos.Post post,
            RoomDiscoveryService.RoommateLinkedRoom linked,
            CategoryResponse cat) {
        if (linked != null && linked.maLpt() != null && cat.getMaLpt().equals(linked.maLpt())) {
            return true;
        }
        String postType = normalizePhrase(
                Objects.toString(post.loaiPhong(), "") + " " + (linked == null ? "" : Objects.toString(linked.tenLoaiPhong(), "")));
        if (postType.isBlank()) return false;
        String catNorm = normalizePhrase(cat.getTenLoaiPhongTro());
        if (postType.contains(catNorm) || catNorm.contains(postType)) return true;
        for (String segment : catNorm.split("[/,\\-()]+")) {
            String clean = segment.trim();
            if (clean.length() >= 3 && postType.contains(clean)) return true;
        }
        return false;
    }

    private static boolean matchesAllAmenities(
            RoomDiscoveryService.RoommateLinkedRoom linked,
            String postText,
            List<AmenityResponse> amenities) {
        for (AmenityResponse am : amenities) {
            if (linked != null && linked.amenityIds().contains(am.getMaTienIch())) continue;
            String normAm = normalizePhrase(am.getTenTienIch());
            LinkedHashSet<String> terms = new LinkedHashSet<>();
            terms.add(normAm);
            for (List<String> group : AMENITY_SYNONYM_GROUPS) {
                if (group.stream().anyMatch(t -> normAm.contains(t) || t.contains(normAm))) {
                    terms.addAll(group);
                }
            }
            if (terms.stream().noneMatch(t -> containsPhrase(postText, t))) {
                return false;
            }
        }
        return true;
    }

    private static boolean matchesAllHabits(String postText, List<HabitRule> habits) {
        for (HabitRule rule : habits) {
            boolean ok = rule.postMatches().stream().anyMatch(m -> {
                if (!containsPhrase(postText, m)) return false;
                if (rule.excludeNegated()) {
                    return !containsPhrase(postText, "khong " + m)
                            && !containsPhrase(postText, "ko " + m)
                            && !containsPhrase(postText, "k " + m);
                }
                return true;
            });
            if (!ok) return false;
        }
        return true;
    }

    private static boolean matchesUtilityCriteria(
            SearchCriteria criteria, Long elec, Long water, Boolean waterByPerson) {
        if (criteria == null) return true;
        if (criteria.minElectricityPrice() != null) {
            if (elec == null || elec < criteria.minElectricityPrice()) return false;
        }
        if (criteria.maxElectricityPrice() != null) {
            if (elec == null) return false;
            if (criteria.maxElectricityPrice() == 0) {
                if (elec > 0) return false;
            } else {
                if ((criteria.minElectricityPrice() == null || criteria.minElectricityPrice() > 0) && elec <= 0) return false;
                if (elec > criteria.maxElectricityPrice()) return false;
            }
        }
        if (criteria.minWaterPrice() != null) {
            if (water == null || water < criteria.minWaterPrice()) return false;
        }
        if (criteria.maxWaterPrice() != null) {
            if (water == null) return false;
            if (criteria.maxWaterPrice() == 0) {
                if (water > 0) return false;
            } else {
                if ((criteria.minWaterPrice() == null || criteria.minWaterPrice() > 0) && water <= 0) return false;
                if (water > criteria.maxWaterPrice()) return false;
            }
        }
        if (criteria.waterByPerson() != null) {
            if (!criteria.waterByPerson().equals(waterByPerson)) return false;
        }
        return true;
    }

    private static boolean matchesLocationTokens(String haystack, String location) {
        if (haystack.contains(location)) return true;
        String[] tokens = location.split("\\s+");
        int hits = 0;
        int meaningful = 0;
        for (String t : tokens) {
            if (t.length() < 2 || Set.of("quan", "phuong", "huyen", "duong", "thanh", "pho", "tinh").contains(t)) continue;
            meaningful++;
            if (haystack.contains(t)) hits++;
        }
        return meaningful > 0 && hits == meaningful;
    }

    private static String buildPostSearchText(
            RoommateDtos.Post post, RoomDiscoveryService.RoommateLinkedRoom linked) {
        StringBuilder sb = new StringBuilder();
        if (post.khuVuc() != null) sb.append(post.khuVuc()).append(' ');
        if (post.loaiPhong() != null) sb.append(post.loaiPhong()).append(' ');
        if (post.tieuChi() != null) sb.append(String.join(" ", post.tieuChi())).append(' ');
        if (post.moTa() != null) sb.append(post.moTa()).append(' ');
        if (linked != null) {
            if (linked.diaChi() != null) sb.append(linked.diaChi()).append(' ');
            if (linked.tenLoaiPhong() != null) sb.append(linked.tenLoaiPhong()).append(' ');
            if (linked.amenityNames() != null) sb.append(String.join(" ", linked.amenityNames())).append(' ');
        }
        return normalizePhrase(sb.toString());
    }

    private static double computeScore(
            RoommateDtos.Post post,
            RoomDiscoveryService.RoommateLinkedRoom linked,
            String postText,
            String normPrompt,
            String requestedGender,
            List<HabitRule> habits,
            double distanceKm) {
        double score = 0;
        if (requestedGender != null && requestedGender.equals(post.gioiTinhUuTien())) {
            score += 5.0;
        }
        score += habits.size() * 4.0;
        if (post.tieuChi() != null) {
            String criteriaOnly = normalizePhrase(String.join(" ", post.tieuChi()));
            for (HabitRule rule : habits) {
                if (rule.postMatches().stream().anyMatch(m -> containsPhrase(criteriaOnly, m))) {
                    score += 3.0;
                }
            }
        }
        long lexical = Arrays.stream(normPrompt.split("\\s+"))
                .filter(t -> t.length() >= 3)
                .distinct()
                .filter(postText::contains)
                .count();
        score += lexical;
        if (linked != null) score += 0.5;
        if (Double.isFinite(distanceKm) && distanceKm < NEARBY_RADIUS_KM) {
            score += Math.max(0, 5.0 - distanceKm * 0.3);
        }
        return score;
    }

    private static Comparator<ScoredPost> buildComparator(String sort, boolean nearby) {
        if ("PRICE_ASC".equals(sort)) {
            return Comparator.comparingLong((ScoredPost s) -> s.post().chiPhiMoiNguoi())
                    .thenComparingDouble(ScoredPost::distanceKm);
        }
        if ("PRICE_DESC".equals(sort)) {
            return Comparator.comparingLong((ScoredPost s) -> s.post().chiPhiMoiNguoi()).reversed()
                    .thenComparingDouble(ScoredPost::distanceKm);
        }
        if ("ELECTRICITY_ASC".equals(sort)) {
            return Comparator.comparingLong((ScoredPost s) -> normalizeUtilAsc(s.post().giaDien()));
        }
        if ("ELECTRICITY_DESC".equals(sort)) {
            return Comparator.comparingLong((ScoredPost s) -> normalizeUtilDesc(s.post().giaDien())).reversed();
        }
        if ("WATER_ASC".equals(sort)) {
            return Comparator.comparingLong((ScoredPost s) -> normalizeUtilAsc(s.post().giaNuoc()));
        }
        if ("WATER_DESC".equals(sort)) {
            return Comparator.comparingLong((ScoredPost s) -> normalizeUtilDesc(s.post().giaNuoc())).reversed();
        }
        if (nearby) {
            return Comparator.comparingDouble(ScoredPost::distanceKm)
                    .thenComparing(Comparator.comparingDouble(ScoredPost::score).reversed());
        }
        return Comparator.comparingDouble(ScoredPost::score).reversed()
                .thenComparingLong(s -> s.post().chiPhiMoiNguoi());
    }

    private static long normalizeUtilAsc(Long val) {
        return (val == null || val <= 0) ? Long.MAX_VALUE : val;
    }

    private static long normalizeUtilDesc(Long val) {
        return (val == null || val <= 0) ? -1L : val;
    }

    private static double distanceKm(double lat1, double lng1, double lat2, double lng2) {
        double earthRadiusKm = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                        * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    private static boolean containsPhrase(String haystack, String needle) {
        if (haystack == null || needle == null || needle.isBlank()) return false;
        return (" " + haystack + " ").contains(" " + needle.trim() + " ");
    }

    private static String normalizePhrase(String value) {
        return AiSearchService.normalize(value)
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9\\s]", " ")
                .replaceAll("\\s+", " ")
                .trim();
    }
}
