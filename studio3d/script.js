/**
     * =========================================================================
     * 1. ARCHITECTURAL DATA DEFINITIONS: MATERIALS, SUNDRIES & PRESETS
     * =========================================================================
     */
    const MATERIAL_GROUPS = [
      {
        key: 'concrete',
        label: '1. Bê tông kết cấu',
        unit: 'm³',
        basePrice: 1280000,
        options: {
          hand_mix: { name: 'Trộn tay tại chỗ Mác 200', mult: 0.90, spec: 'Xi măng PCB40 + đá 1x2 trộn máy cối tại công trình' },
          fresh_250: { name: 'Bê tông tươi thương phẩm Mác 250', mult: 1.00, spec: 'Bơm cần/bơm ngang, kiểm định mẫu nén chuẩn 28 ngày' },
          fresh_300: { name: 'Bê tông tươi thương phẩm Mác 300', mult: 1.12, spec: 'Cường độ cao, phụ gia chống thấm & đông kết ổn định' }
        }
      },
      {
        key: 'rebar',
        label: '2. Thép kết cấu chịu lực',
        unit: 'kg',
        basePrice: 17200,
        options: {
          std_steel: { name: 'Thép tổ hợp phổ thông CB300', mult: 0.93, spec: 'Thép cuộn & thép vằn tiêu chuẩn xây dựng dân dụng' },
          vina_kyoei: { name: 'Thép Việt Nhật Vina Kyoei CB400', mult: 1.04, spec: 'Độ dẻo cao, chịu uốn & liên kết bê tông vượt trội' },
          hoa_phat: { name: 'Thép Hòa Phát CB400-V', mult: 1.00, spec: 'Thép thanh vằn cường độ cao, đồng đều tiết diện' }
        }
      },
      {
        key: 'brick',
        label: '3. Gạch xây tường & vách',
        unit: 'viên',
        basePrice: 1380,
        options: {
          tuynel_4: { name: 'Gạch ống Tuynel 4 lỗ (8×8×18)', mult: 1.00, spec: 'Gạch đất sét nung truyền thống, nhẹ tường & dễ đi ống' },
          tuynel_solid: { name: 'Gạch đặc Tuynel (chống ẩm & chịu lực)', mult: 1.28, spec: 'Dùng cho tường móng, khu WC, vị trí treo đồ nặng' },
          aac_block: { name: 'Gạch bê tông khí chưng áp AAC', mult: 1.45, spec: 'Siêu nhẹ, cách âm & cách nhiệt gấp 2 lần gạch thường' }
        }
      },
      {
        key: 'sand_cement',
        label: '4. Cát & Xi măng xây tô',
        unit: 'gói m³ quy đổi',
        basePrice: 890000,
        options: {
          std_pcb40: { name: 'Xi măng PCB40 + Cát vàng tiêu chuẩn', mult: 1.00, spec: 'Cát bê tông hạt lớn + cát xây tô sàng sạch tạp chất' },
          premium_washed: { name: 'Xi măng đa dụng cao cấp + Cát tuyển rửa sạch', mult: 1.15, spec: 'Hạn chế rạn nứt bề mặt trát, độ bám dính mác vữa cao' }
        }
      },
      {
        key: 'flooring',
        label: '5. Gạch / Sàn lát nền',
        unit: 'm²',
        basePrice: 235000,
        wallHex: 0xf8fafc,
        floorHex: 0xe2e8f0,
        options: {
          ceramic_60: { name: 'Gạch Ceramic 60×60 men bóng/mờ', mult: 0.82, spec: 'Xương đỏ/bán sứ, phù hợp nhà phố tối ưu chi phí', floorHex: 0xe2e8f0 },
          granite_80: { name: 'Gạch Granite bóng kiếng 80×80', mult: 1.00, spec: 'Xương đá đồng chất chịu lực cao, chống trầy xước', floorHex: 0xf1f5f9 },
          wood_laminate: { name: 'Sàn gỗ công nghiệp cốt xanh HDF 12mm', mult: 1.32, spec: 'Ấm chân, chống ẩm tốt, hèm khóa sáp nến êm ái', floorHex: 0xd97706 },
          marble_natural: { name: 'Đá Marble tự nhiên cao cấp', mult: 2.35, spec: 'Vân đá sang trọng, đánh bóng chống thấm bề mặt', floorHex: 0xfef3c7 }
        }
      },
      {
        key: 'paint',
        label: '6. Sơn nội & ngoại thất',
        unit: 'm² tường sơn',
        basePrice: 48000,
        options: {
          eco_paint: { name: 'Sơn kinh tế tiêu chuẩn (1 lót + 2 phủ)', mult: 0.80, spec: 'Độ phủ tốt, màu sắc tươi sáng cho công trình tiết kiệm', wallHex: 0xf1f5f9 },
          washable_pro: { name: 'Sơn lau chùi hiệu quả Dulux / Jotun', mult: 1.00, spec: 'Màng sơn mịn, lau chùi vết bẩn dễ dàng, bền màu 8 năm', wallHex: 0xf8fafc },
          weather_shield: { name: 'Sơn chống thấm & tự làm sạch cao cấp', mult: 1.35, spec: 'Chống kiềm hóa, kháng tia UV & giảm nhiệt tường ngoài', wallHex: 0xfefce8 }
        }
      },
      {
        key: 'facade',
        label: '7. Ốp hoàn thiện mặt tiền',
        unit: 'm² mặt tiền',
        basePrice: 420000,
        options: {
          ext_paint: { name: 'Sơn nước ngoại thất & chỉ nổi', mult: 0.65, spec: 'Tạo điểm nhấn phào chỉ và mảng màu kiến trúc', facadeHex: 0xcbd5e1 },
          granite_facade: { name: 'Đá Granite ốp mặt tiền tầng trệt & cột', mult: 1.00, spec: 'Đá tự nhiên bền vững trước nắng mưa, sang trọng', facadeHex: 0x475569 },
          wpc_stone: { name: 'Lam gỗ nhựa WPC + Đá rối tự nhiên', mult: 1.28, spec: 'Chống nắng hướng Tây, thẩm mỹ biệt thự/nhà phố hiện đại', facadeHex: 0x92400e }
        }
      },
      {
        key: 'doors',
        label: '8. Hệ cửa & Kính kiến trúc',
        unit: 'm² cửa',
        basePrice: 1850000,
        options: {
          alu_basic: { name: 'Nhôm cỏ hệ 700/1000 + kính thường 5mm', mult: 0.72, spec: 'Giải pháp tiết kiệm cho cửa sổ & cửa thông phòng', frameHex: 0x94a3b8 },
          xingfa_8mm: { name: 'Nhôm Xingfa nhập khẩu + kính cường lực 8mm', mult: 1.00, spec: 'Gioăng kép EPDM kín khít, cách âm & chống nước mưa tốt', frameHex: 0x1e293b },
          thermal_lowe: { name: 'Nhôm cầu cách nhiệt + kính hộp Low-E', mult: 1.68, spec: 'Cách âm vượt trội & ngăn bức xạ nhiệt mặt trời tối đa', frameHex: 0x0f172a }
        }
      },
      {
        key: 'mep',
        label: '9. Hệ thống Điện & Nước (M&E)',
        unit: 'm² sàn',
        basePrice: 265000,
        options: {
          pvc_cadivi: { name: 'Ống PVC Bình Minh + dây Cadivi tiêu chuẩn', mult: 0.88, spec: 'Thiết bị đóng cắt & chiếu sáng LED dân dụng phổ thông' },
          ppr_panasonic: { name: 'Ống nhiệt PPR + dây chống cháy + thiết bị Panasonic/Schneider', mult: 1.00, spec: 'Chịu áp lực nước nóng lạnh cao, aptomat chống giật RCBO' }
        }
      }
    ];

    function createInitialSundries() {
      return [
        // Group 1: Vật tư phụ & Hóa chất thi công
        {
          id: 'sika_waterproof',
          group: 'Vật tư phụ & Hóa chất thi công',
          name: 'Chống thấm Sika / Kova (sàn WC, ban công, mái)',
          unit: 'm² chống thấm',
          qtyFn: (c) => c.wcCount * 14 + c.balconyArea + c.roofConvArea * 0.45,
          decimals: 1,
          grade: 'standard',
          enabled: true,
          grades: {
            basic: { label: 'Tiêu chuẩn (1 lớp)', price: 95000 },
            standard: { label: 'Khá (2 lớp + lưới gia cường)', price: 135000 },
            premium: { label: 'Cao cấp (Polyurethane đàn hồi)', price: 195000 }
          }
        },
        {
          id: 'tile_adhesive',
          group: 'Vật tư phụ & Hóa chất thi công',
          name: 'Keo dán gạch & keo chà ron chống thấm',
          unit: 'bao 25kg',
          qtyFn: (c) => Math.max(4, c.tileArea / 5.5),
          decimals: 0,
          grade: 'standard',
          enabled: true,
          grades: {
            basic: { label: 'Tiêu chuẩn (Gốc xi măng)', price: 145000 },
            standard: { label: 'Khá (Keo Polymer + ron chống bám bẩn)', price: 195000 },
            premium: { label: 'Cao cấp (Keo khổ lớn + ron Epoxy)', price: 285000 }
          }
        },
        {
          id: 'skim_coat',
          group: 'Vật tư phụ & Hóa chất thi công',
          name: 'Bột bả Matit nội & ngoại thất làm phẳng tường',
          unit: 'bao 40kg',
          qtyFn: (c) => Math.max(6, c.paintArea / 28),
          decimals: 0,
          grade: 'standard',
          enabled: true,
          grades: {
            basic: { label: 'Tiêu chuẩn', price: 240000 },
            standard: { label: 'Khá (Dẻo mịn chống nứt)', price: 310000 },
            premium: { label: 'Cao cấp (Chống ẩm ngoại thất)', price: 390000 }
          }
        },
        {
          id: 'crack_mesh',
          group: 'Vật tư phụ & Hóa chất thi công',
          name: 'Lưới thủy tinh chống nứt vị trí tiếp giáp cột - tường',
          unit: 'm²',
          qtyFn: (c) => Math.max(20, c.wallArea * 0.22),
          decimals: 1,
          grade: 'standard',
          enabled: true,
          grades: {
            basic: { label: 'Tiêu chuẩn (75g/m²)', price: 12000 },
            standard: { label: 'Khá (145g/m² chịu kiềm)', price: 19000 },
            premium: { label: 'Cao cấp (160g/m² + băng góc)', price: 26000 }
          }
        },
        {
          id: 'nails_wire_spacers',
          group: 'Vật tư phụ & Hóa chất thi công',
          name: 'Đinh – dây kẽm buộc – con kê bê tông bảo vệ cốt thép',
          unit: 'kg quy đổi',
          qtyFn: (c) => c.totalConvertedArea * 0.65,
          decimals: 1,
          grade: 'standard',
          enabled: true,
          grades: {
            basic: { label: 'Tiêu chuẩn (Kẽm đen + kê nhựa)', price: 24000 },
            standard: { label: 'Khá (Kẽm mạ + con kê bê tông mác cao)', price: 31000 },
            premium: { label: 'Cao cấp (Đinh thép cứng + kê đồng bộ)', price: 38000 }
          }
        },
        {
          id: 'tape_tarpaulin',
          group: 'Vật tư phụ & Hóa chất thi công',
          name: 'Băng keo giấy sơn – bạt che phủ bảo vệ sàn hoàn thiện',
          unit: 'bộ/cuộn',
          qtyFn: (c) => Math.max(4, Math.ceil(c.totalSlabArea / 35) + c.floors * 2),
          decimals: 0,
          grade: 'standard',
          enabled: true,
          grades: {
            basic: { label: 'Tiêu chuẩn (Nilông mỏng)', price: 120000 },
            standard: { label: 'Khá (Bạt lưới chắn bụi + xốp lót sàn)', price: 185000 },
            premium: { label: 'Cao cấp (Tấm PP bảo vệ sàn chịu lực)', price: 265000 }
          }
        },

        // Group 2: Phụ kiện kim khí & Hoàn thiện nhỏ
        {
          id: 'hinges_304',
          group: 'Phụ kiện kim khí & Hoàn thiện nhỏ',
          name: 'Bản lề inox 304, chốt âm & tay co thủy lực cửa',
          unit: 'bộ cửa',
          qtyFn: (c) => c.doorCount,
          decimals: 0,
          grade: 'standard',
          enabled: true,
          grades: {
            basic: { label: 'Tiêu chuẩn (Inox 201)', price: 165000 },
            standard: { label: 'Khá (Inox 304 bạc đạn êm)', price: 260000 },
            premium: { label: 'Cao cấp (Inox 304 dày + tay co)', price: 420000 }
          }
        },
        {
          id: 'door_locks',
          group: 'Phụ kiện kim khí & Hoàn thiện nhỏ',
          name: 'Khóa cửa chính thông minh & khóa tay gạt các phòng',
          unit: 'bộ',
          qtyFn: (c) => c.doorCount,
          decimals: 0,
          grade: 'standard',
          enabled: true,
          grades: {
            basic: { label: 'Tiêu chuẩn (Khóa cơ tay gạt)', price: 450000 },
            standard: { label: 'Khá (Khóa chính vân tay + phòng Inox)', price: 980000 },
            premium: { label: 'Cao cấp (FaceID cửa chính + đồng bộ)', price: 1650000 }
          }
        },
        {
          id: 'corner_trims',
          group: 'Phụ kiện kim khí & Hoàn thiện nhỏ',
          name: 'Nẹp nhôm / đồng trang trí góc tường, mũi bậc cầu thang',
          unit: 'mét dài',
          qtyFn: (c) => c.floors * 28 + c.wcCount * 12,
          decimals: 0,
          grade: 'standard',
          enabled: true,
          grades: {
            basic: { label: 'Tiêu chuẩn (Nẹp nhựa PVC)', price: 28000 },
            standard: { label: 'Khá (Nẹp hợp kim nhôm mạ Anode)', price: 55000 },
            premium: { label: 'Cao cấp (Nẹp đồng nguyên chất / Inox 304)', price: 115000 }
          }
        },
        {
          id: 'molding_pu',
          group: 'Phụ kiện kim khí & Hoàn thiện nhỏ',
          name: 'Phào chỉ PU / thạch cao trang trí trần & mảng tường',
          unit: 'mét dài',
          qtyFn: (c) => (c.hasLiving ? 32 : 16) + c.bedrooms * 18,
          decimals: 0,
          grade: 'standard',
          enabled: true,
          grades: {
            basic: { label: 'Tiêu chuẩn (Chỉ thạch cao trơn)', price: 45000 },
            standard: { label: 'Khá (Phào chỉ PU chống ẩm)', price: 85000 },
            premium: { label: 'Cao cấp (Phào PU hoa văn + nhũ)', price: 145000 }
          }
        },
        {
          id: 'silicone_foam',
          group: 'Phụ kiện kim khí & Hoàn thiện nhỏ',
          name: 'Silicon trung tính chống nấm mốc & keo bọt nở chèn khe cửa',
          unit: 'tuýp/chai',
          qtyFn: (c) => Math.max(8, c.doorCount * 2 + c.wcCount * 3),
          decimals: 0,
          grade: 'standard',
          enabled: true,
          grades: {
            basic: { label: 'Tiêu chuẩn', price: 65000 },
            standard: { label: 'Khá (Apollo A500/A600 + Foam PU)', price: 92000 },
            premium: { label: 'Cao cấp (Dow Corning / MS Polymer)', price: 135000 }
          }
        },

        // Group 3: Dụng cụ & Thiết bị phục vụ thi công (Thuê/Khấu hao)
        {
          id: 'scaffolding_rental',
          group: 'Dụng cụ & Thiết bị phục vụ thi công (Thuê/Khấu hao)',
          name: 'Hệ giàn giáo thép, cây chống tăng & ván khuôn cốp pha',
          unit: 'tháng/đợt',
          qtyFn: (c) => Math.max(2, c.floors + 1),
          decimals: 0,
          grade: 'standard',
          enabled: true,
          grades: {
            basic: { label: 'Tiêu chuẩn (Giáo khung + ván ép)', price: 3200000 },
            standard: { label: 'Khá (Giáo ống dày + cốp pha phủ phim)', price: 4600000 },
            premium: { label: 'Cao cấp (Hệ Ringlock an toàn cao)', price: 6400000 }
          }
        },
        {
          id: 'mixer_vibrator',
          group: 'Dụng cụ & Thiết bị phục vụ thi công (Thuê/Khấu hao)',
          name: 'Máy trộn bê tông & máy đầm dùi, đầm bàn',
          unit: 'gói công trình',
          qtyFn: (c) => Number((0.8 + c.floors * 0.25).toFixed(2)),
          decimals: 2,
          grade: 'standard',
          enabled: true,
          grades: {
            basic: { label: 'Tiêu chuẩn', price: 2400000 },
            standard: { label: 'Khá (Đầm dùi tần số cao)', price: 3400000 },
            premium: { label: 'Cao cấp (Đồng bộ máy thi công mới)', price: 4600000 }
          }
        },
        {
          id: 'cutter_drill_laser',
          group: 'Dụng cụ & Thiết bị phục vụ thi công (Thuê/Khấu hao)',
          name: 'Máy cắt gạch bàn – máy khoan bê tông – máy laser cân mực',
          unit: 'bộ khấu hao',
          qtyFn: (c) => Math.max(1, Math.ceil(c.floors / 2)),
          decimals: 0,
          grade: 'standard',
          enabled: true,
          grades: {
            basic: { label: 'Tiêu chuẩn (Laser tia đỏ)', price: 1850000 },
            standard: { label: 'Khá (Laser 12 tia xanh + lưỡi kim cương)', price: 2750000 },
            premium: { label: 'Cao cấp (Bàn cắt gạch khổ lớn + Bosch/Makita)', price: 3900000 }
          }
        },
        {
          id: 'wheelbarrow_ppe',
          group: 'Dụng cụ & Thiết bị phục vụ thi công (Thuê/Khấu hao)',
          name: 'Xe rùa – xẻng – bay – thước nhôm 2m – đồ bảo hộ lao động',
          unit: 'bộ đội thợ',
          qtyFn: (c) => Math.max(2, c.floors + 1),
          decimals: 0,
          grade: 'standard',
          enabled: true,
          grades: {
            basic: { label: 'Tiêu chuẩn', price: 950000 },
            standard: { label: 'Khá (Đầy đủ mũ, dây an toàn, giày BH)', price: 1350000 },
            premium: { label: 'Cao cấp (Dụng cụ thợ nề chuyên nghiệp)', price: 1850000 }
          }
        }
      ];
    }

    const PRESET_TEMPLATES = {
      townhouse3: {
        name: 'Nhà phố 3 tầng hiện đại (5×16m)',
        client: 'Gia đình Anh Hoàng — Nhà phố 3 tầng',
        budget: 2200000000,
        style: 'Hiện đại',
        purpose: 'Gia đình 4 người',
        reqHeat: true,
        reqSound: true,
        reqGarden: false,
        reqRoughOpt: false,
        width: 5.0,
        depth: 16.0,
        floors: 3,
        floorHeight: 3.4,
        yard: 18,
        balcony: 1.2,
        foundation: 'coc',
        roof: 'japanese',
        bedrooms: 3,
        wc: 3,
        hasLiving: true,
        hasKitchen: true,
        hasWorship: true,
        materials: {
          concrete: 'fresh_250',
          rebar: 'hoa_phat',
          brick: 'tuynel_4',
          sand_cement: 'std_pcb40',
          flooring: 'granite_80',
          paint: 'washable_pro',
          facade: 'granite_facade',
          doors: 'xingfa_8mm',
          mep: 'ppr_panasonic'
        }
      },
      level4_jp: {
        name: 'Nhà cấp 4 mái Nhật (8×14m)',
        client: 'Gia đình Chú Hùng — Nhà vườn mái Nhật',
        budget: 1350000000,
        style: 'Mái Nhật',
        purpose: 'Nghỉ dưỡng',
        reqHeat: true,
        reqSound: false,
        reqGarden: true,
        reqRoughOpt: false,
        width: 8.0,
        depth: 14.0,
        floors: 1,
        floorHeight: 3.8,
        yard: 42,
        balcony: 0.0,
        foundation: 'bang',
        roof: 'japanese',
        bedrooms: 3,
        wc: 2,
        hasLiving: true,
        hasKitchen: true,
        hasWorship: true,
        materials: {
          concrete: 'fresh_250',
          rebar: 'hoa_phat',
          brick: 'tuynel_4',
          sand_cement: 'premium_washed',
          flooring: 'wood_laminate',
          paint: 'weather_shield',
          facade: 'wpc_stone',
          doors: 'xingfa_8mm',
          mep: 'ppr_panasonic'
        }
      },
      villa2_thai: {
        name: 'Biệt thự mini 2 tầng mái Thái (9×12m)',
        client: 'Anh Tuấn & Chị Mai — Biệt thự mini',
        budget: 2850000000,
        style: 'Tân cổ điển',
        purpose: 'Gia đình 4 người',
        reqHeat: true,
        reqSound: true,
        reqGarden: true,
        reqRoughOpt: false,
        width: 9.0,
        depth: 12.0,
        floors: 2,
        floorHeight: 3.6,
        yard: 36,
        balcony: 1.4,
        foundation: 'coc',
        roof: 'thai',
        bedrooms: 4,
        wc: 4,
        hasLiving: true,
        hasKitchen: true,
        hasWorship: true,
        materials: {
          concrete: 'fresh_300',
          rebar: 'vina_kyoei',
          brick: 'tuynel_solid',
          sand_cement: 'premium_washed',
          flooring: 'marble_natural',
          paint: 'weather_shield',
          facade: 'wpc_stone',
          doors: 'thermal_lowe',
          mep: 'ppr_panasonic'
        }
      },
      budget_tube: {
        name: 'Nhà ống tối ưu ngân sách (4×14m)',
        client: 'Vợ chồng trẻ Minh & Thảo — Nhà ống 2 tầng',
        budget: 1100000000,
        style: 'Tối giản',
        purpose: 'Gia đình 4 người',
        reqHeat: false,
        reqSound: false,
        reqGarden: false,
        reqRoughOpt: true,
        width: 4.0,
        depth: 14.0,
        floors: 2,
        floorHeight: 3.3,
        yard: 10,
        balcony: 0.9,
        foundation: 'don',
        roof: 'metal',
        bedrooms: 2,
        wc: 2,
        hasLiving: true,
        hasKitchen: true,
        hasWorship: false,
        materials: {
          concrete: 'hand_mix',
          rebar: 'std_steel',
          brick: 'tuynel_4',
          sand_cement: 'std_pcb40',
          flooring: 'ceramic_60',
          paint: 'eco_paint',
          facade: 'ext_paint',
          doors: 'alu_basic',
          mep: 'pvc_cadivi'
        }
      }
    };

    const FOUNDATION_META = {
      don: { label: 'Móng đơn', factor: 0.30, steelMult: 0.85, concMult: 0.78 },
      bang: { label: 'Móng băng', factor: 0.50, steelMult: 1.00, concMult: 1.00 },
      coc: { label: 'Móng cọc BTCT', factor: 0.70, steelMult: 1.32, concMult: 1.24 }
    };

    const ROOF_META = {
      flat: { label: 'Mái bằng BTCT', factor: 0.50, concMult: 1.22, roofHex: 0x64748b },
      japanese: { label: 'Mái Nhật', factor: 0.65, concMult: 0.88, roofHex: 0x1e293b },
      thai: { label: 'Mái Thái', factor: 0.70, concMult: 0.85, roofHex: 0x9a3412 },
      metal: { label: 'Mái tôn cách nhiệt', factor: 0.35, concMult: 0.45, roofHex: 0x0369a1 }
    };

    // Master Application State
    const appState = {
      brief: {
        client: 'Gia đình Anh Hoàng — Nhà phố 3 tầng',
        budget: 2200000000,
        style: 'Hiện đại',
        purpose: 'Gia đình 4 người',
        reqHeat: true,
        reqSound: true,
        reqGarden: false,
        reqRoughOpt: false
      },
      geo: {
        width: 5.0,
        depth: 16.0,
        floors: 3,
        floorHeight: 3.4,
        yard: 18,
        balcony: 1.2,
        foundation: 'coc',
        roof: 'japanese'
      },
      rooms: {
        bedrooms: 3,
        wc: 3,
        hasLiving: true,
        hasKitchen: true,
        hasWorship: true
      },
      materials: {
        concrete: 'fresh_250',
        rebar: 'hoa_phat',
        brick: 'tuynel_4',
        sand_cement: 'std_pcb40',
        flooring: 'granite_80',
        paint: 'washable_pro',
        facade: 'granite_facade',
        doors: 'xingfa_8mm',
        mep: 'ppr_panasonic'
      },
      materialPriceOverrides: {},
      sundries: createInitialSundries(),
      sundryQtyOverrides: {},
      labor: {
        roughPerM2: 1150000,
        finishPerM2: 650000,
        logisticsMult: 1.0,
        wastagePercent: 5.5
      },
      view3D: {
        cameraPreset: 'perspective',
        floorSlice: 'all',
        xray: false,
        wireframe: false,
        layers: {
          foundation: true,
          structure: true,
          walls: true,
          facade: true,
          roof: true,
          interior: true,
          scaffolding: true
        }
      },
      activeTab: 'tab-brief',
      boqFilter: 'all',
      scenarios: { A: null, B: null, C: null }
    };

    /**
     * =========================================================================
     * 2. FORMATTING & NOTIFICATION HELPERS
     * =========================================================================
     */
    function formatVND(val) {
      return Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
    }

    function formatNum(val, dec = 1) {
      return Number(val || 0).toLocaleString('vi-VN', {
        minimumFractionDigits: dec,
        maximumFractionDigits: dec
      });
    }

    let toastTimeout = null;
    function showToast(msg) {
      const box = document.getElementById('toast-box');
      const txt = document.getElementById('toast-text');
      if (!box || !txt) return;
      txt.textContent = msg;
      box.classList.remove('opacity-0', 'translate-y-2');
      box.classList.add('opacity-100', 'translate-y-0');
      clearTimeout(toastTimeout);
      toastTimeout = setTimeout(() => {
        box.classList.remove('opacity-100', 'translate-y-0');
        box.classList.add('opacity-0', 'translate-y-2');
      }, 2400);
    }

    /**
     * =========================================================================
     * 3. REALISTIC QUANTITY & COST ESTIMATION ENGINE
     * =========================================================================
     */
    function getMaterialUnitPrice(groupKey) {
      const grp = MATERIAL_GROUPS.find((g) => g.key === groupKey);
      if (!grp) return 0;
      const selKey = appState.materials[groupKey];
      const opt = grp.options[selKey] || Object.values(grp.options)[0];
      const overrideKey = `${groupKey}:${selKey}`;
      if (appState.materialPriceOverrides[overrideKey] !== undefined) {
        return appState.materialPriceOverrides[overrideKey];
      }
      return Math.round(grp.basePrice * opt.mult);
    }

    function computeFullEstimate() {
      const g = appState.geo;
      const r = appState.rooms;
      const fnd = FOUNDATION_META[g.foundation] || FOUNDATION_META.coc;
      const rf = ROOF_META[g.roof] || ROOF_META.japanese;
      const wasteRate = (appState.labor.wastagePercent || 0) / 100;
      const wasteMult = 1 + wasteRate;
      const logMult = appState.labor.logisticsMult || 1.0;

      // Areas
      const floorPrint = g.width * g.depth;
      const totalSlabArea = floorPrint * g.floors;
      const balconyFloors = Math.max(0, g.floors - 1);
      const balconyArea = g.balcony > 0 ? g.width * g.balcony * balconyFloors : 0;

      const foundationConvArea = floorPrint * fnd.factor;
      const floorsConvArea = totalSlabArea;
      const balconyYardConvArea = balconyArea * 0.7 + g.yard * 0.35;
      const roofConvArea = floorPrint * rf.factor;
      const totalConvertedArea = foundationConvArea + floorsConvArea + balconyYardConvArea + roofConvArea;

      // Wall, door, tile, paint & MEP quantities
      const exteriorPerimeter = (g.width + g.depth) * 2;
      const interiorWallLength = (r.bedrooms * 6.5) + (r.wc * 4.5) + (r.hasKitchen ? 4.0 : 0) + (r.hasWorship ? 3.5 : 0);
      const grossWallArea = (exteriorPerimeter * g.floors + interiorWallLength) * (g.floorHeight - 0.22);
      const doorCount = 2 + r.bedrooms + r.wc + (r.hasWorship ? 1 : 0) + balconyFloors;
      const doorWindowArea = doorCount * 2.1 + g.floors * 3.6;
      const wallArea = Math.max(30, grossWallArea - doorWindowArea);
      const facadeArea = g.width * g.floorHeight * g.floors * 0.72;
      const tileArea = totalSlabArea * 0.92 + balconyArea + r.wc * 18 + (r.hasKitchen ? 8 : 0);
      const paintArea = wallArea * 1.85 + totalSlabArea * 0.88;

      // Primary Material Quantities (with wastage)
      const concreteM3 = (totalSlabArea * 0.24 * fnd.concMult * rf.concMult) * wasteMult;
      const rebarKg = (totalConvertedArea * 34.5 * fnd.steelMult) * wasteMult;
      const brickUnits = (wallArea * 68) * wasteMult;
      const sandCementUnits = (totalConvertedArea * 0.26) * wasteMult;
      const tileQty = tileArea * wasteMult;
      const paintQty = paintArea * wasteMult;
      const facadeQty = facadeArea * wasteMult;
      const doorsQty = doorWindowArea * wasteMult;
      const mepQty = totalSlabArea;

      const boqItems = [];

      // Helper to push main material line
      const addMainMat = (groupKey, category, qty, dec) => {
        const grp = MATERIAL_GROUPS.find((x) => x.key === groupKey);
        const selKey = appState.materials[groupKey];
        const opt = grp.options[selKey] || Object.values(grp.options)[0];
        const unitPrice = getMaterialUnitPrice(groupKey);
        const total = qty * unitPrice * logMult;
        boqItems.push({
          id: `mat_${groupKey}`,
          editType: 'material',
          editKey: `${groupKey}:${selKey}`,
          category,
          catLabel: category === 'rough' ? 'Phần thô' : 'Hoàn thiện',
          name: grp.label.replace(/^\d+\.\s*/, ''),
          spec: opt.name,
          qty,
          unit: grp.unit,
          decimals: dec,
          wastagePct: appState.labor.wastagePercent,
          unitPrice,
          total
        });
      };

      addMainMat('concrete', 'rough', concreteM3, 1);
      addMainMat('rebar', 'rough', rebarKg, 0);
      addMainMat('brick', 'rough', brickUnits, 0);
      addMainMat('sand_cement', 'rough', sandCementUnits, 1);
      addMainMat('flooring', 'finish', tileQty, 1);
      addMainMat('paint', 'finish', paintQty, 1);
      addMainMat('facade', 'finish', facadeQty, 1);
      addMainMat('doors', 'finish', doorsQty, 1);
      addMainMat('mep', 'finish', mepQty, 1);

      // Sundries, Hardware & Tools
      const sundryCtx = {
        floors: g.floors,
        floorPrint,
        totalSlabArea,
        balconyArea,
        roofConvArea,
        totalConvertedArea,
        wallArea,
        tileArea,
        paintArea,
        bedrooms: r.bedrooms,
        wcCount: r.wc,
        doorCount,
        hasLiving: r.hasLiving
      };

      const computedSundries = appState.sundries.map((s) => {
        const autoQty = s.qtyFn(sundryCtx);
        const qty = appState.sundryQtyOverrides[s.id] !== undefined
          ? appState.sundryQtyOverrides[s.id]
          : autoQty;
        const gObj = s.grades[s.grade] || s.grades.standard;
        const total = s.enabled ? qty * gObj.price * wasteMult : 0;

        if (s.enabled) {
          boqItems.push({
            id: `sun_${s.id}`,
            editType: 'sundry',
            editKey: s.id,
            category: 'sundries',
            catLabel: 'Tạp dụng cụ',
            name: s.name,
            spec: gObj.label,
            qty: qty * wasteMult,
            unit: s.unit,
            decimals: s.decimals,
            wastagePct: appState.labor.wastagePercent,
            unitPrice: gObj.price,
            total
          });
        }

        return {
          ...s,
          autoQty,
          qty,
          unitPrice: gObj.price,
          gradeLabel: gObj.label,
          total
        };
      });

      // Labor & Logistics
      const roughLaborTotal = totalConvertedArea * appState.labor.roughPerM2 * logMult;
      const finishLaborTotal = totalConvertedArea * appState.labor.finishPerM2 * logMult;

      boqItems.push({
        id: 'labor_rough',
        editType: 'labor_rough',
        editKey: 'roughPerM2',
        category: 'labor',
        catLabel: 'Nhân công',
        name: 'Nhân công xây dựng phần thô & kết cấu',
        spec: `Hệ số vận chuyển ${logMult.toFixed(2)}x`,
        qty: totalConvertedArea,
        unit: 'm² quy đổi',
        decimals: 1,
        wastagePct: 0,
        unitPrice: appState.labor.roughPerM2,
        total: roughLaborTotal
      });

      boqItems.push({
        id: 'labor_finish',
        editType: 'labor_finish',
        editKey: 'finishPerM2',
        category: 'labor',
        catLabel: 'Nhân công',
        name: 'Nhân công hoàn thiện ốp lát, sơn bả & lắp đặt',
        spec: `Hệ số vận chuyển ${logMult.toFixed(2)}x`,
        qty: totalConvertedArea,
        unit: 'm² quy đổi',
        decimals: 1,
        wastagePct: 0,
        unitPrice: appState.labor.finishPerM2,
        total: finishLaborTotal
      });

      const roughTotal = boqItems.filter((i) => i.category === 'rough').reduce((a, b) => a + b.total, 0);
      const finishTotal = boqItems.filter((i) => i.category === 'finish').reduce((a, b) => a + b.total, 0);
      const sundriesTotal = boqItems.filter((i) => i.category === 'sundries').reduce((a, b) => a + b.total, 0);
      const laborTotal = boqItems.filter((i) => i.category === 'labor').reduce((a, b) => a + b.total, 0);
      const grandTotal = roughTotal + finishTotal + sundriesTotal + laborTotal;
      const costPerM2 = totalConvertedArea > 0 ? grandTotal / totalConvertedArea : 0;

      // Component breakdown for 3D Raycast Inspector
      const componentMetrics = {
        foundation: {
          name: `Hệ móng (${fnd.label})`,
          qty: `${formatNum(foundationConvArea, 1)} m² quy đổi`,
          cost: formatVND(roughTotal * 0.28 + roughLaborTotal * 0.22),
          material: `${MATERIAL_GROUPS[0].options[appState.materials.concrete].name} · ${MATERIAL_GROUPS[1].options[appState.materials.rebar].name}`
        },
        structure: {
          name: `Khung cột, dầm & sàn BTCT (${g.floors} tầng)`,
          qty: `${formatNum(concreteM3, 1)} m³ BT · ${formatNum(rebarKg, 0)} kg thép`,
          cost: formatVND(roughTotal * 0.48 + roughLaborTotal * 0.45),
          material: `${MATERIAL_GROUPS[0].options[appState.materials.concrete].name} · ${MATERIAL_GROUPS[1].options[appState.materials.rebar].name}`
        },
        walls: {
          name: 'Hệ tường bao & vách ngăn phòng',
          qty: `${formatNum(brickUnits, 0)} viên gạch · ${formatNum(wallArea, 1)} m² tường`,
          cost: formatVND(roughTotal * 0.24 + finishTotal * 0.22),
          material: `${MATERIAL_GROUPS[2].options[appState.materials.brick].name} · ${MATERIAL_GROUPS[5].options[appState.materials.paint].name}`
        },
        facade: {
          name: 'Mặt tiền, ban công & hệ cửa kính',
          qty: `${formatNum(facadeArea, 1)} m² mặt tiền · ${formatNum(doorWindowArea, 1)} m² cửa`,
          cost: formatVND(finishTotal * 0.46),
          material: `${MATERIAL_GROUPS[6].options[appState.materials.facade].name} · ${MATERIAL_GROUPS[7].options[appState.materials.doors].name}`
        },
        roof: {
          name: `Hệ mái kiến trúc (${rf.label})`,
          qty: `${formatNum(roofConvArea, 1)} m² mái quy đổi`,
          cost: formatVND(roughTotal * 0.14 + finishTotal * 0.12),
          material: `${rf.label}${appState.brief.reqHeat ? ' + lớp cách nhiệt chống nóng' : ''}`
        },
        interior: {
          name: `Không gian nội thất (${r.bedrooms} PN, ${r.wc} WC)`,
          qty: `${formatNum(tileArea, 1)} m² lát nền/ốp WC · ${doorCount} bộ cửa`,
          cost: formatVND(finishTotal * 0.42 + finishLaborTotal * 0.55),
          material: `${MATERIAL_GROUPS[4].options[appState.materials.flooring].name} · ${MATERIAL_GROUPS[8].options[appState.materials.mep].name}`
        },
        scaffolding: {
          name: 'Giàn giáo, cốp pha & vật tư phụ hiện trường',
          qty: `${computedSundries.filter((x) => x.enabled).length} hạng mục tạp dụng cụ`,
          cost: formatVND(sundriesTotal),
          material: 'Giàn giáo thép, lưới chống nứt, chống thấm Sika, keo dán gạch & bảo hộ lao động'
        }
      };

      return {
        floorPrint,
        totalSlabArea,
        balconyArea,
        foundationConvArea,
        roofConvArea,
        totalConvertedArea,
        doorCount,
        boqItems,
        computedSundries,
        roughTotal,
        finishTotal,
        sundriesTotal,
        laborTotal,
        grandTotal,
        costPerM2,
        componentMetrics
      };
    }

    /**
     * =========================================================================
     * 4. UI RENDERING (TABS, BUDGET METER, CHART, BOQ TABLE, REPORTS)
     * =========================================================================
     */
    function renderMaterialsTab() {
      const container = document.getElementById('materials-variant-list');
      if (!container) return;

      container.innerHTML = MATERIAL_GROUPS.map((grp) => {
        const currentKey = appState.materials[grp.key];
        const currentOpt = grp.options[currentKey] || Object.values(grp.options)[0];
        const unitPrice = getMaterialUnitPrice(grp.key);

        const optionsHtml = Object.entries(grp.options)
          .map(([optKey, opt]) => {
            const p = Math.round(grp.basePrice * opt.mult);
            return `<option value="${optKey}" ${optKey === currentKey ? 'selected' : ''}>${opt.name} (${formatVND(p)}/${grp.unit})</option>`;
          })
          .join('');

        return `
          <div class="p-3 rounded-xl bg-slate-50 border border-slate-200/90 space-y-2">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-bold text-slate-900">${grp.label}</span>
              <span class="text-[11px] font-bold text-teal-800 tabular-nums">${formatVND(unitPrice)} / ${grp.unit}</span>
            </div>
            <select data-mat-group="${grp.key}" class="mat-variant-select w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600">
              ${optionsHtml}
            </select>
            <p class="text-[11px] text-slate-500 leading-snug">${currentOpt.spec}</p>
          </div>
        `;
      }).join('');

      container.querySelectorAll('.mat-variant-select').forEach((sel) => {
        sel.addEventListener('change', (e) => {
          const grpKey = e.target.dataset.matGroup;
          appState.materials[grpKey] = e.target.value;
          updateAll(true);
          showToast('Đã cập nhật chủng loại vật liệu & mô hình 3D');
        });
      });
    }

    function renderSundriesTab(calc) {
      const container = document.getElementById('sundries-catalog-container');
      const totalEl = document.getElementById('sundries-tab-total');
      if (totalEl) totalEl.textContent = formatVND(calc.sundriesTotal);
      if (!container) return;

      const groups = [
        'Vật tư phụ & Hóa chất thi công',
        'Phụ kiện kim khí & Hoàn thiện nhỏ',
        'Dụng cụ & Thiết bị phục vụ thi công (Thuê/Khấu hao)'
      ];

      container.innerHTML = groups.map((gName) => {
        const items = calc.computedSundries.filter((s) => s.group === gName);
        const itemsHtml = items.map((item) => {
          const gradeOpts = Object.entries(item.grades)
            .map(([gKey, gObj]) => `<option value="${gKey}" ${item.grade === gKey ? 'selected' : ''}>${gObj.label} (${formatVND(gObj.price)})</option>`)
            .join('');

          return `
            <div class="p-2.5 rounded-xl border ${item.enabled ? 'bg-white border-slate-200' : 'bg-slate-100/70 border-slate-200/60 opacity-65'} space-y-2">
              <div class="flex items-start justify-between gap-2">
                <label class="inline-flex items-start gap-2 cursor-pointer select-none">
                  <input type="checkbox" data-sun-toggle="${item.id}" ${item.enabled ? 'checked' : ''} class="mt-0.5 rounded text-indigo-600 cursor-pointer" />
                  <span class="text-xs font-bold text-slate-900 leading-snug">${item.name}</span>
                </label>
                <span class="text-xs font-extrabold text-indigo-900 tabular-nums shrink-0">${formatVND(item.total)}</span>
              </div>

              <div class="grid grid-cols-12 gap-1.5 items-center text-[11px]">
                <div class="col-span-6">
                  <select data-sun-grade="${item.id}" class="w-full rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 font-medium text-slate-800">
                    ${gradeOpts}
                  </select>
                </div>
                <div class="col-span-3">
                  <input type="number" min="0" step="0.5" data-sun-qty="${item.id}" value="${Number(item.qty.toFixed(item.decimals))}" title="Số lượng (${item.unit})" class="w-full text-right rounded-lg border border-slate-300 bg-white px-1.5 py-1 font-semibold tabular-nums" />
                </div>
                <div class="col-span-3">
                  <input type="number" min="0" step="1000" data-sun-price="${item.id}" value="${Math.round(item.unitPrice)}" title="Đơn giá (đ/${item.unit})" class="w-full text-right rounded-lg border border-slate-300 bg-white px-1.5 py-1 font-semibold tabular-nums" />
                </div>
              </div>
            </div>
          `;
        }).join('');

        return `
          <div class="space-y-2">
            <h3 class="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 border-b border-slate-200 pb-1">${gName}</h3>
            <div class="space-y-2">${itemsHtml}</div>
          </div>
        `;
      }).join('');

      container.querySelectorAll('input[data-sun-toggle]').forEach((el) => {
        el.addEventListener('change', (e) => {
          const item = appState.sundries.find((x) => x.id === e.target.dataset.sunToggle);
          if (item) {
            item.enabled = e.target.checked;
            updateAll(false);
          }
        });
      });

      container.querySelectorAll('select[data-sun-grade]').forEach((el) => {
        el.addEventListener('change', (e) => {
          const item = appState.sundries.find((x) => x.id === e.target.dataset.sunGrade);
          if (item) {
            item.grade = e.target.value;
            updateAll(false);
          }
        });
      });

      container.querySelectorAll('input[data-sun-qty]').forEach((el) => {
        el.addEventListener('change', (e) => {
          const val = parseFloat(e.target.value);
          if (!Number.isNaN(val) && val >= 0) {
            appState.sundryQtyOverrides[e.target.dataset.sunQty] = val;
            updateAll(false);
          }
        });
      });

      container.querySelectorAll('input[data-sun-price]').forEach((el) => {
        el.addEventListener('change', (e) => {
          const val = parseFloat(e.target.value);
          const item = appState.sundries.find((x) => x.id === e.target.dataset.sunPrice);
          if (item && !Number.isNaN(val) && val >= 0) {
            item.grades[item.grade].price = Math.round(val);
            updateAll(false);
          }
        });
      });
    }

    function renderCostDoughnutChart(calc) {
      const canvas = document.getElementById('cost-chart-canvas');
      const legendEl = document.getElementById('chart-legend');
      if (!canvas || !legendEl) return;

      const slices = [
        { label: 'Vật tư phần thô', value: calc.roughTotal, color: '#d97706' },
        { label: 'Vật tư hoàn thiện & M&E', value: calc.finishTotal, color: '#0f766e' },
        { label: 'Tạp dụng cụ & Vật tư phụ', value: calc.sundriesTotal, color: '#4f46e5' },
        { label: 'Nhân công & Vận chuyển', value: calc.laborTotal, color: '#059669' }
      ];
      const total = Math.max(1, calc.grandTotal);

      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const radius = Math.min(w, h) / 2 - 10;
      ctx.clearRect(0, 0, w, h);

      let startAngle = -Math.PI / 2;
      slices.forEach((s) => {
        const angle = (s.value / total) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, radius, startAngle, startAngle + angle);
        ctx.closePath();
        ctx.fillStyle = s.color;
        ctx.fill();
        startAngle += angle;
      });

      // Inner cutout for Doughnut look
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.58, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.font = '700 11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TỶ TRỌNG', cx, cy - 6);
      ctx.fillStyle = '#64748b';
      ctx.font = '600 10px Inter, sans-serif';
      ctx.fillText('100% Dự toán', cx, cy + 8);

      legendEl.innerHTML = slices.map((s) => {
        const pct = ((s.value / total) * 100).toFixed(1);
        return `
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-1.5 min-w-0">
              <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${s.color}"></span>
              <span class="truncate text-slate-700 font-medium">${s.label}</span>
            </div>
            <div class="text-right shrink-0 tabular-nums">
              <span class="font-bold text-slate-900">${pct}%</span>
              <span class="text-[11px] text-slate-500 ml-1">(${formatVND(s.value)})</span>
            </div>
          </div>
        `;
      }).join('');
    }

    function renderBOQTab(calc) {
      document.getElementById('kpi-rough-sundries').textContent = formatVND(calc.roughTotal + calc.sundriesTotal);
      document.getElementById('kpi-finish-mep').textContent = formatVND(calc.finishTotal);
      document.getElementById('kpi-sundries-only').textContent = formatVND(calc.sundriesTotal);
      document.getElementById('kpi-labor-logistics').textContent = formatVND(calc.laborTotal);

      renderCostDoughnutChart(calc);

      const tbody = document.getElementById('boq-table-body');
      if (!tbody) return;

      const filtered = calc.boqItems.filter((item) =>
        appState.boqFilter === 'all' ? true : item.category === appState.boqFilter
      );

      const badgeMap = {
        rough: 'bg-amber-100 text-amber-900',
        finish: 'bg-teal-100 text-teal-900',
        sundries: 'bg-indigo-100 text-indigo-900',
        labor: 'bg-emerald-100 text-emerald-900'
      };

      tbody.innerHTML = filtered.map((item) => `
        <tr class="hover:bg-slate-50">
          <td class="py-2 px-2.5">
            <div class="flex items-center gap-1.5">
              <span class="px-1.5 py-0.5 rounded text-[9px] font-bold ${badgeMap[item.category]}">${item.catLabel}</span>
              <span class="font-bold text-slate-900">${item.name}</span>
            </div>
            <div class="text-[10px] text-slate-500 mt-0.5">${item.spec}</div>
          </td>
          <td class="py-2 px-1.5 text-right font-semibold tabular-nums">${formatNum(item.qty, item.decimals)}</td>
          <td class="py-2 px-1.5 text-center text-slate-600">${item.unit}</td>
          <td class="py-2 px-1.5 text-right text-slate-500 tabular-nums">${item.wastagePct}%</td>
          <td class="py-2 px-2 text-right">
            <input
              type="number"
              min="0"
              step="1000"
              data-boq-type="${item.editType}"
              data-boq-key="${item.editKey}"
              value="${Math.round(item.unitPrice)}"
              class="boq-price-inp w-24 text-right rounded-lg border border-slate-300 bg-white px-1.5 py-1 text-xs font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </td>
          <td class="py-2 px-2.5 text-right font-extrabold text-slate-900 tabular-nums whitespace-nowrap">
            ${formatVND(item.total)}
          </td>
        </tr>
      `).join('');

      tbody.querySelectorAll('.boq-price-inp').forEach((inp) => {
        inp.addEventListener('change', (e) => {
          const val = parseFloat(e.target.value);
          if (Number.isNaN(val) || val < 0) return;
          const t = e.target.dataset.boqType;
          const k = e.target.dataset.boqKey;
          if (t === 'material') {
            appState.materialPriceOverrides[k] = Math.round(val);
          } else if (t === 'sundry') {
            const sun = appState.sundries.find((x) => x.id === k);
            if (sun) sun.grades[sun.grade].price = Math.round(val);
          } else if (t === 'labor_rough') {
            appState.labor.roughPerM2 = Math.round(val);
            document.getElementById('inp-labor-rough').value = Math.round(val);
          } else if (t === 'labor_finish') {
            appState.labor.finishPerM2 = Math.round(val);
            document.getElementById('inp-labor-finish').value = Math.round(val);
          }
          updateAll(false);
        });
      });
    }

    function updateBudgetAlignmentMeter(calc) {
      const targetBudget = Math.max(100000000, appState.brief.budget || 2200000000);
      const ratio = (calc.grandTotal / targetBudget) * 100;
      const box = document.getElementById('budget-meter-box');
      const lbl = document.getElementById('budget-status-label');
      const ratioTxt = document.getElementById('budget-ratio-text');
      const bar = document.getElementById('budget-progress-bar');
      const tip = document.getElementById('budget-architect-tip');

      ratioTxt.textContent = `${ratio.toFixed(1)}% / ${formatVND(targetBudget)}`;
      bar.style.width = `${Math.min(100, ratio)}%`;

      if (ratio <= 100) {
        box.className = 'p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs';
        lbl.className = 'font-bold text-emerald-900';
        lbl.textContent = 'Đạt ngân sách mục tiêu';
        ratioTxt.className = 'font-bold text-emerald-800 tabular-nums';
        bar.className = 'h-full bg-emerald-600 transition-all duration-300';
        tip.className = 'text-[11px] text-emerald-900 leading-snug';
        tip.textContent = `Gợi ý KTS: Dư ${formatVND(targetBudget - calc.grandTotal)} so với ngân sách khách; có thể nâng cấp cửa kính cách âm hoặc thiết bị vệ sinh.`;
      } else if (ratio <= 112) {
        box.className = 'p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs';
        lbl.className = 'font-bold text-amber-900';
        lbl.textContent = 'Vượt nhẹ ngân sách (+' + (ratio - 100).toFixed(1) + '%)';
        ratioTxt.className = 'font-bold text-amber-800 tabular-nums';
        bar.className = 'h-full bg-amber-500 transition-all duration-300';
        tip.className = 'text-[11px] text-amber-900 leading-snug';
        tip.textContent = `Gợi ý KTS: Vượt ${formatVND(calc.grandTotal - targetBudget)}. Có thể chuyển sàn sang Granite 80×80 hoặc điều chỉnh độ vươn ban công để về đúng ngân sách.`;
      } else {
        box.className = 'p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs';
        lbl.className = 'font-bold text-rose-900';
        lbl.textContent = 'Vượt ngân sách (+' + (ratio - 100).toFixed(1) + '%)';
        ratioTxt.className = 'font-bold text-rose-800 tabular-nums';
        bar.className = 'h-full bg-rose-600 transition-all duration-300';
        tip.className = 'text-[11px] text-rose-900 leading-snug';
        tip.textContent = `Gợi ý KTS: Vượt ${formatVND(calc.grandTotal - targetBudget)}. Nên tối ưu diện tích sàn, chọn móng băng hoặc gói vật liệu tiêu chuẩn ở Tab 2.`;
      }
    }

    function updateAll(rebuild3D = false) {
      const calc = computeFullEstimate();

      // Update labels & top summary
      document.getElementById('lbl-geo-width').textContent = `${appState.geo.width.toFixed(1)} m`;
      document.getElementById('lbl-geo-depth').textContent = `${appState.geo.depth.toFixed(1)} m`;
      document.getElementById('lbl-geo-floors').textContent = `${appState.geo.floors} tầng`;
      document.getElementById('lbl-geo-floor-height').textContent = `${appState.geo.floorHeight.toFixed(1)} m`;
      document.getElementById('lbl-geo-yard').textContent = `${appState.geo.yard} m²`;
      document.getElementById('lbl-geo-balcony').textContent = `${appState.geo.balcony.toFixed(1)} m`;

      document.getElementById('top-grand-total').textContent = formatVND(calc.grandTotal);
      document.getElementById('top-cost-per-m2').textContent = `${formatVND(calc.costPerM2)}/m²`;
      document.getElementById('top-total-area').textContent = `${formatNum(calc.totalConvertedArea, 1)} m² quy đổi`;

      document.getElementById('hud-total-cost').textContent = formatVND(calc.grandTotal);
      const rfLabel = (ROOF_META[appState.geo.roof] || ROOF_META.japanese).label;
      document.getElementById('hud-house-summary').textContent =
        `${appState.geo.width.toFixed(1)}×${appState.geo.depth.toFixed(1)}m · ${appState.geo.floors} tầng · ${rfLabel}`;

      updateBudgetAlignmentMeter(calc);
      renderMaterialsTab();
      renderSundriesTab(calc);
      renderBOQTab(calc);

      if (rebuild3D && threeReady) {
        rebuildHouse3D(calc);
      }
    }

    /**
     * =========================================================================
     * 5. ROCK-SOLID THREE.JS 3D ARCHITECTURAL HOUSE ENGINE
     * =========================================================================
     */
    let scene, camera, renderer, controls, resizeObserver;
    let houseRoot, layerGroups = {};
    let raycaster, pointer;
    let interactiveMeshes = [];
    let selectedMesh = null, hoveredMesh = null;
    let threeReady = false;
    let cameraLerp = null;

    function set3DStatus(ok, title, msg) {
      const pill = document.getElementById('webgl-status-pill');
      const fb = document.getElementById('webgl-fallback');
      if (pill) {
        pill.className = ok
          ? 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-900/85 text-emerald-300 backdrop-blur-xs border border-slate-700 shadow-sm'
          : 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-900/90 text-amber-300 backdrop-blur-xs border border-amber-600/50 shadow-sm';
        pill.innerHTML = ok
          ? '<span class="w-2 h-2 rounded-full bg-emerald-400"></span><span>3D Sẵn sàng • WebGL</span>'
          : '<span class="w-2 h-2 rounded-full bg-amber-400"></span><span>Sơ đồ 2.5D Fallback</span>';
      }
      if (fb) {
        if (ok) {
          fb.classList.add('hidden');
        } else {
          if (title) document.getElementById('fallback-title').textContent = title;
          if (msg) document.getElementById('fallback-msg').textContent = msg;
          fb.classList.remove('hidden');
        }
      }
    }

    function initThreeEngine() {
      const container = document.getElementById('viewport-3d');
      if (!container) return;

      try {
        if (typeof window.THREE === 'undefined') {
          set3DStatus(
            false,
            'Chưa tải được thư viện Three.js',
            'Kết nối mạng hoặc trình chặn script đã ngăn tải Three.js. Bấm "Thử khởi tạo lại 3D WebGL" hoặc tiếp tục dùng bảng dự toán bên phải.'
          );
          return;
        }

        const w = Math.max(320, container.clientWidth || 640);
        const h = Math.max(440, container.clientHeight || 540);

        const existingCanvas = container.querySelector('canvas');
        if (existingCanvas) existingCanvas.remove();

        scene = new THREE.Scene();
        scene.background = new THREE.Color(0xdbeafe);
        scene.fog = new THREE.FogExp2(0xdbeafe, 0.0075);

        camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 320);
        camera.position.set(19, 14.5, 22);

        renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
        renderer.setSize(w, h, false);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.06;

        renderer.domElement.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
          threeReady = false;
          set3DStatus(false, 'Ngữ cảnh đồ họa WebGL tạm ngắt', 'Bấm nút bên dưới để khôi phục khung nhìn 3D.');
        });

        container.appendChild(renderer.domElement);

        if (typeof THREE.OrbitControls === 'function') {
          controls = new THREE.OrbitControls(camera, renderer.domElement);
          controls.enableDamping = true;
          controls.dampingFactor = 0.065;
          controls.minDistance = 5;
          controls.maxDistance = 90;
          controls.maxPolarAngle = Math.PI / 2 - 0.02;
          controls.target.set(0, 3.6, 0);
        } else {
          controls = null;
        }

        // Daylight Sky, Hemisphere & Sun Directional Lighting with Shadows
        const hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0x64748b, 0.68);
        hemiLight.position.set(0, 40, 0);
        scene.add(hemiLight);

        const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.25);
        sunLight.position.set(22, 32, 18);
        sunLight.castShadow = true;
        sunLight.shadow.mapSize.width = 2048;
        sunLight.shadow.mapSize.height = 2048;
        sunLight.shadow.camera.near = 2;
        sunLight.shadow.camera.far = 100;
        const dShadow = 28;
        sunLight.shadow.camera.left = -dShadow;
        sunLight.shadow.camera.right = dShadow;
        sunLight.shadow.camera.top = dShadow;
        sunLight.shadow.camera.bottom = -dShadow;
        sunLight.shadow.bias = -0.0005;
        scene.add(sunLight);

        const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.38);
        fillLight.position.set(-18, 12, -16);
        scene.add(fillLight);

        // Ground & Architectural Grid
        const ground = new THREE.Mesh(
          new THREE.PlaneGeometry(140, 140),
          new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.92 })
        );
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = -0.04;
        ground.receiveShadow = true;
        scene.add(ground);

        const grid = new THREE.GridHelper(80, 40, 0x64748b, 0x94a3b8);
        grid.position.y = -0.02;
        grid.material.transparent = true;
        grid.material.opacity = 0.32;
        scene.add(grid);

        // Layer Groups
        houseRoot = new THREE.Group();
        ['site', 'foundation', 'structure', 'walls', 'facade', 'roof', 'interior', 'scaffolding'].forEach((k) => {
          layerGroups[k] = new THREE.Group();
          houseRoot.add(layerGroups[k]);
        });
        scene.add(houseRoot);

        // Raycaster for Hover & Click Inspection
        raycaster = new THREE.Raycaster();
        pointer = new THREE.Vector2();

        renderer.domElement.addEventListener('pointerdown', (e) => {
          cameraLerp = null;
          renderer.domElement.dataset.px = e.clientX;
          renderer.domElement.dataset.py = e.clientY;
        });

        renderer.domElement.addEventListener('pointermove', (e) => {
          handle3DHover(e);
        });

        renderer.domElement.addEventListener('pointerup', (e) => {
          const dx = Math.abs(e.clientX - parseFloat(renderer.domElement.dataset.px || 0));
          const dy = Math.abs(e.clientY - parseFloat(renderer.domElement.dataset.py || 0));
          if (dx < 5 && dy < 5) {
            handle3DClick(e);
          }
        });

        // ResizeObserver + window resize so canvas never collapses to 0x0
        const syncSize = () => {
          if (!container || !renderer || !camera) return;
          const nw = Math.max(320, container.clientWidth);
          const nh = Math.max(440, container.clientHeight);
          camera.aspect = nw / nh;
          camera.updateProjectionMatrix();
          renderer.setSize(nw, nh, false);
        };

        if (typeof ResizeObserver !== 'undefined') {
          if (resizeObserver) resizeObserver.disconnect();
          resizeObserver = new ResizeObserver(syncSize);
          resizeObserver.observe(container);
        }
        window.addEventListener('resize', syncSize);

        threeReady = true;
        set3DStatus(true);
        rebuildHouse3D(computeFullEstimate());
      } catch (err) {
        threeReady = false;
        set3DStatus(
          false,
          'Lỗi khởi tạo 3D WebGL',
          (err && err.message) ? err.message : 'Trình duyệt từ chối khởi tạo WebGL.'
        );
      }
    }

    function disposeGroup(group) {
      if (!group) return;
      while (group.children.length > 0) {
        const obj = group.children[0];
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
        group.remove(obj);
      }
    }

    function bindInspectable(mesh, componentKey) {
      mesh.userData.compKey = componentKey;
      mesh.userData.baseEmissive = mesh.material.emissive ? mesh.material.emissive.clone() : new THREE.Color(0x000000);
      interactiveMeshes.push(mesh);
    }

    function getIntersectedObject(event) {
      if (!renderer || !camera || !interactiveMeshes.length) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const visibleList = interactiveMeshes.filter((m) => {
        let p = m;
        while (p) {
          if (!p.visible) return false;
          p = p.parent;
        }
        return true;
      });
      const hits = raycaster.intersectObjects(visibleList, false);
      return hits.length > 0 ? hits[0].object : null;
    }

    function handle3DHover(event) {
      const hit = getIntersectedObject(event);
      if (hoveredMesh && hoveredMesh !== selectedMesh && hoveredMesh.material.emissive) {
        hoveredMesh.material.emissive.copy(hoveredMesh.userData.baseEmissive);
      }
      hoveredMesh = hit;
      if (hoveredMesh && hoveredMesh !== selectedMesh && hoveredMesh.material.emissive) {
        hoveredMesh.material.emissive.setHex(0x134e4a);
      }
    }

    function handle3DClick(event) {
      const hit = getIntersectedObject(event);
      if (!hit) return;
      if (selectedMesh && selectedMesh.material.emissive) {
        selectedMesh.material.emissive.copy(selectedMesh.userData.baseEmissive);
      }
      selectedMesh = hit;
      if (selectedMesh.material.emissive) {
        selectedMesh.material.emissive.setHex(0x78350f);
      }

      const calc = computeFullEstimate();
      const meta = calc.componentMetrics[hit.userData.compKey];
      if (meta) {
        document.getElementById('insp-name').textContent = meta.name;
        document.getElementById('insp-tag').textContent = 'Cấu kiện đã chọn';
        document.getElementById('insp-qty').textContent = meta.qty;
        document.getElementById('insp-cost').textContent = meta.cost;
        document.getElementById('insp-material').textContent = `Vật liệu: ${meta.material}`;
      }
    }

    function addStylizedTree(group, x, z, scale = 1) {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11 * scale, 0.17 * scale, 1.3 * scale, 8),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })
      );
      trunk.position.set(x, 0.65 * scale, z);
      trunk.castShadow = true;
      group.add(trunk);

      const crown = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.95 * scale, 1),
        new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 })
      );
      crown.position.set(x, 1.75 * scale, z);
      crown.castShadow = true;
      group.add(crown);
    }

    function rebuildHouse3D(calc) {
      if (!threeReady || !houseRoot) return;

      Object.values(layerGroups).forEach(disposeGroup);
      interactiveMeshes = [];
      selectedMesh = null;
      hoveredMesh = null;

      const g = appState.geo;
      const r = appState.rooms;
      const w = g.width;
      const d = g.depth;
      const floors = g.floors;
      const floorH = g.floorHeight;
      const slabT = 0.22;
      const isXray = appState.view3D.xray;
      const isWire = appState.view3D.wireframe;

      const maxVisibleFloor = appState.view3D.floorSlice === 'all'
        ? floors
        : Math.min(floors, Math.max(1, parseInt(appState.view3D.floorSlice, 10) || floors));

      // Extract colors from selected material variants
      const floorOpt = MATERIAL_GROUPS[4].options[appState.materials.flooring] || MATERIAL_GROUPS[4].options.granite_80;
      const paintOpt = MATERIAL_GROUPS[5].options[appState.materials.paint] || MATERIAL_GROUPS[5].options.washable_pro;
      const facadeOpt = MATERIAL_GROUPS[6].options[appState.materials.facade] || MATERIAL_GROUPS[6].options.granite_facade;
      const doorOpt = MATERIAL_GROUPS[7].options[appState.materials.doors] || MATERIAL_GROUPS[7].options.xingfa_8mm;
      const roofMeta = ROOF_META[g.roof] || ROOF_META.japanese;

      const makeMat = (hex, opts = {}) => {
        const trans = isXray || !!opts.transparent;
        const opa = isXray ? (opts.xrayOpa || 0.28) : (opts.opacity !== undefined ? opts.opacity : 1);
        return new THREE.MeshStandardMaterial({
          color: hex,
          roughness: opts.roughness !== undefined ? opts.roughness : 0.75,
          metalness: opts.metalness !== undefined ? opts.metalness : 0.08,
          transparent: trans,
          opacity: opa,
          wireframe: isWire,
          depthWrite: !trans || !!opts.depthWrite
        });
      };

      const lawnMat = makeMat(appState.brief.reqGarden ? 0x22c55e : 0x4ade80, { roughness: 0.9 });
      const streetMat = makeMat(0x475569, { roughness: 0.85 });
      const sidewalkMat = makeMat(0xe2e8f0, { roughness: 0.8 });
      const fndMat = makeMat(0x475569, { roughness: 0.9 });
      const colMat = makeMat(0x64748b, { roughness: 0.65, metalness: 0.15 });
      const slabMat = makeMat(floorOpt.floorHex || 0xf1f5f9, { roughness: 0.65, xrayOpa: 0.26 });
      const wallMat = makeMat(paintOpt.wallHex || 0xf8fafc, { roughness: 0.78, xrayOpa: 0.22 });
      const partMat = makeMat(0xe2e8f0, { roughness: 0.82, xrayOpa: 0.22 });
      const facadeMat = makeMat(facadeOpt.facadeHex || 0x475569, { roughness: 0.55 });
      const frameMat = makeMat(doorOpt.frameHex || 0x1e293b, { roughness: 0.4, metalness: 0.35 });
      const glassMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        roughness: 0.12,
        metalness: 0.45,
        transparent: true,
        opacity: isXray ? 0.22 : 0.66,
        wireframe: isWire
      });
      const roofMat = makeMat(roofMeta.roofHex, { roughness: 0.6, xrayOpa: 0.28 });

      // 1. Sunlit Architectural Lawn, Sidewalk & Street Plot
      const yardPad = Math.max(3.2, Math.sqrt(g.yard + 16) * 0.75);
      const plotW = w + yardPad * 1.6;
      const plotD = d + yardPad * 1.9;

      const lawn = new THREE.Mesh(new THREE.BoxGeometry(plotW, 0.1, plotD), lawnMat);
      lawn.position.set(0, 0.05, 0.6);
      lawn.receiveShadow = true;
      layerGroups.site.add(lawn);

      const driveway = new THREE.Mesh(new THREE.BoxGeometry(Math.min(3.0, w * 0.52), 0.12, yardPad + 0.8), sidewalkMat);
      driveway.position.set(0, 0.065, d / 2 + (yardPad + 0.8) / 2);
      driveway.receiveShadow = true;
      layerGroups.site.add(driveway);

      const streetZ = 0.6 + plotD / 2 + 1.8;
      const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(plotW + 8, 0.14, 1.4), sidewalkMat);
      sidewalk.position.set(0, 0.07, streetZ - 1.1);
      sidewalk.receiveShadow = true;
      layerGroups.site.add(sidewalk);

      const street = new THREE.Mesh(new THREE.BoxGeometry(plotW + 8, 0.08, 3.2), streetMat);
      street.position.set(0, 0.04, streetZ + 1.2);
      street.receiveShadow = true;
      layerGroups.site.add(street);

      addStylizedTree(layerGroups.site, -plotW / 2 + 1.1, d / 2 + 1.2, 1.0);
      addStylizedTree(layerGroups.site, plotW / 2 - 1.1, d / 2 + 1.0, 0.9);
      if (appState.brief.reqGarden) {
        addStylizedTree(layerGroups.site, -plotW / 2 + 1.2, -d / 2 - 1.0, 1.15);
        addStylizedTree(layerGroups.site, plotW / 2 - 1.2, -d / 2 - 1.0, 1.05);
      }

      // 2. Foundation Plinth, Pads & Piles
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, 0.38, d + 0.36), fndMat);
      plinth.position.set(0, 0.26, 0);
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      bindInspectable(plinth, 'foundation');
      layerGroups.foundation.add(plinth);

      const colX = [-w / 2 + 0.2, 0, w / 2 - 0.2];
      const colZ = [-d / 2 + 0.2, 0, d / 2 - 0.2];
      colX.forEach((cx) => {
        colZ.forEach((cz) => {
          const pad = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.16, 0.75), fndMat);
          pad.position.set(cx, 0.14, cz);
          layerGroups.foundation.add(pad);

          if (g.foundation === 'coc') {
            const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.8, 10), colMat);
            pile.position.set(cx, 0.04, cz);
            layerGroups.foundation.add(pile);
          }
        });
      });

      // 3. Per-Floor Structure, Walls, Facade, Doors & Interior
      const baseFloorY = 0.45;
      const woodMat = makeMat(0x92400e, { roughness: 0.65 });
      const sofaMat = makeMat(0x334155, { roughness: 0.75 });
      const bedMat = makeMat(0xf8fafc, { roughness: 0.8 });

      for (let f = 0; f < maxVisibleFloor; f++) {
        const y0 = baseFloorY + f * floorH;
        const isSlicedTop = (f === maxVisibleFloor - 1) && (maxVisibleFloor < floors);

        // Columns & Perimeter Beams
        colX.forEach((cx) => {
          colZ.forEach((cz) => {
            const col = new THREE.Mesh(new THREE.BoxGeometry(0.26, floorH, 0.26), colMat);
            col.position.set(cx, y0 + floorH / 2, cz);
            col.castShadow = true;
            col.receiveShadow = true;
            bindInspectable(col, 'structure');
            layerGroups.structure.add(col);
          });
        });

        const beamF = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.25, 0.24), colMat);
        beamF.position.set(0, y0 + floorH - 0.125, d / 2 - 0.12);
        layerGroups.structure.add(beamF);

        const beamB = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.25, 0.24), colMat);
        beamB.position.set(0, y0 + floorH - 0.125, -d / 2 + 0.12);
        layerGroups.structure.add(beamB);

        // Floor Slab
        const slab = new THREE.Mesh(new THREE.BoxGeometry(w, slabT, d), slabMat);
        slab.position.set(0, y0 + slabT / 2, 0);
        slab.castShadow = true;
        slab.receiveShadow = true;
        bindInspectable(slab, 'structure');
        layerGroups.structure.add(slab);

        // Masonry Exterior Walls (cut low if sliced)
        const wallH = isSlicedTop ? 0.55 : (floorH - slabT);
        const wallY = y0 + slabT + wallH / 2;

        const backWall = new THREE.Mesh(new THREE.BoxGeometry(w - 0.18, wallH, 0.2), wallMat);
        backWall.position.set(0, wallY, -d / 2 + 0.1);
        backWall.castShadow = true;
        backWall.receiveShadow = true;
        bindInspectable(backWall, 'walls');
        layerGroups.walls.add(backWall);

        [-1, 1].forEach((side) => {
          const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, wallH, d - 0.18), wallMat);
          sideWall.position.set(side * (w / 2 - 0.1), wallY, 0);
          sideWall.castShadow = true;
          sideWall.receiveShadow = true;
          bindInspectable(sideWall, 'walls');
          layerGroups.walls.add(sideWall);

          if (!isSlicedTop) {
            const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.15, 1.5), glassMat);
            sideWin.position.set(side * (w / 2 - 0.1), y0 + slabT + 1.55, 0);
            bindInspectable(sideWin, 'facade');
            layerGroups.facade.add(sideWin);
          }
        });

        // Front Wall + Main Door + Front Windows + Facade Stone/Wood Accent
        const frontZ = d / 2 - 0.1;
        const doorW = Math.min(1.4, w * 0.28);
        const doorH = Math.min(2.3, wallH);
        const leftW = Math.max(0.5, (w - doorW) * 0.35);
        const rightW = Math.max(0.5, w - doorW - leftW);

        const frontLeft = new THREE.Mesh(new THREE.BoxGeometry(leftW, wallH, 0.2), wallMat);
        frontLeft.position.set(-w / 2 + leftW / 2, wallY, frontZ);
        frontLeft.castShadow = true;
        layerGroups.walls.add(frontLeft);

        const frontRight = new THREE.Mesh(new THREE.BoxGeometry(rightW, wallH, 0.2), wallMat);
        frontRight.position.set(w / 2 - rightW / 2, wallY, frontZ);
        frontRight.castShadow = true;
        layerGroups.walls.add(frontRight);

        if (!isSlicedTop) {
          // Facade Cladding Accent Panel on Right Front Pier
          const cladding = new THREE.Mesh(
            new THREE.BoxGeometry(Math.min(1.35, rightW * 0.72), wallH, 0.08),
            facadeMat
          );
          cladding.position.set(w / 2 - rightW * 0.45, wallY, frontZ + 0.11);
          cladding.castShadow = true;
          bindInspectable(cladding, 'facade');
          layerGroups.facade.add(cladding);

          // Main Entrance Door / Balcony French Door
          const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, 0.16), frameMat);
          doorFrame.position.set(-w / 2 + leftW + doorW / 2, y0 + slabT + doorH / 2, frontZ);
          bindInspectable(doorFrame, 'facade');
          layerGroups.facade.add(doorFrame);

          const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.16, doorH - 0.16, 0.18), glassMat);
          doorGlass.position.copy(doorFrame.position);
          layerGroups.facade.add(doorGlass);

          // Front Picture Window
          const winW = Math.min(1.6, rightW * 0.65);
          const frontWinFrame = new THREE.Mesh(new THREE.BoxGeometry(winW, 1.3, 0.24), frameMat);
          frontWinFrame.position.set(w / 2 - rightW * 0.48, y0 + slabT + 1.55, frontZ);
          layerGroups.facade.add(frontWinFrame);

          const frontWinGlass = new THREE.Mesh(new THREE.BoxGeometry(winW - 0.14, 1.16, 0.26), glassMat);
          frontWinGlass.position.copy(frontWinFrame.position);
          bindInspectable(frontWinGlass, 'facade');
          layerGroups.facade.add(frontWinGlass);
        }

        // Balcony & Glass/Metal Railing on Upper Floors
        if (f >= 1 && g.balcony > 0) {
          const balcW = Math.min(w * 0.88, w - 0.3);
          const balcSlab = new THREE.Mesh(new THREE.BoxGeometry(balcW, 0.18, g.balcony), slabMat);
          balcSlab.position.set(0, y0 + 0.09, d / 2 + g.balcony / 2);
          balcSlab.castShadow = true;
          layerGroups.facade.add(balcSlab);

          const railGlass = new THREE.Mesh(new THREE.BoxGeometry(balcW, 0.88, 0.05), glassMat);
          railGlass.position.set(0, y0 + 0.62, d / 2 + g.balcony - 0.04);
          bindInspectable(railGlass, 'facade');
          layerGroups.facade.add(railGlass);

          const topRail = new THREE.Mesh(new THREE.BoxGeometry(balcW + 0.04, 0.06, 0.08), frameMat);
          topRail.position.set(0, y0 + 1.06, d / 2 + g.balcony - 0.04);
          layerGroups.facade.add(topRail);
        }

        // Interior Room Partitions & Minimal Furniture (visible in X-ray, Slice or Interior Cam)
        if (!isSlicedTop) {
          const pH = wallH - 0.08;
          const pY = y0 + slabT + pH / 2;

          // Mid-house partition wall
          const midWall = new THREE.Mesh(new THREE.BoxGeometry(w * 0.58, pH, 0.12), partMat);
          midWall.position.set(-w * 0.18, pY, 0.15);
          bindInspectable(midWall, 'interior');
          layerGroups.interior.add(midWall);

          // WC box partitions
          const wcW = Math.min(2.0, w * 0.36);
          const wcD = Math.min(2.1, d * 0.22);
          const wcFront = new THREE.Mesh(new THREE.BoxGeometry(wcW, pH, 0.12), partMat);
          wcFront.position.set(w / 2 - wcW / 2 - 0.2, pY, -d / 2 + wcD);
          layerGroups.interior.add(wcFront);

          const wcSide = new THREE.Mesh(new THREE.BoxGeometry(0.12, pH, wcD), partMat);
          wcSide.position.set(w / 2 - wcW - 0.2, pY, -d / 2 + wcD / 2);
          layerGroups.interior.add(wcSide);

          // Staircase flight
          if (f < floors - 1) {
            const steps = 8;
            for (let s = 0; s < steps; s++) {
              const sh = ((s + 1) / steps) * (floorH - slabT);
              const step = new THREE.Mesh(new THREE.BoxGeometry(1.0, sh, 2.1 / steps), woodMat);
              step.position.set(w * 0.2, y0 + slabT + sh / 2, 0.7 + (s / steps) * 2.1);
              layerGroups.interior.add(step);
            }
          }

          const fBase = y0 + slabT;
          if (f === 0 && r.hasLiving) {
            const sofa = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 1.85), sofaMat);
            sofa.position.set(-w / 2 + 0.85, fBase + 0.275, d * 0.22);
            bindInspectable(sofa, 'interior');
            layerGroups.interior.add(sofa);

            const table = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.35, 1.1), woodMat);
            table.position.set(-w / 2 + 1.7, fBase + 0.175, d * 0.22);
            layerGroups.interior.add(table);
          } else {
            const bed = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.45, 1.95), bedMat);
            bed.position.set(-w * 0.2, fBase + 0.225, d * 0.22);
            bindInspectable(bed, 'interior');
            layerGroups.interior.add(bed);
          }

          if (f === 0 && r.hasKitchen) {
            const counter = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.86, Math.min(2.6, d * 0.24)), woodMat);
            counter.position.set(-w / 2 + 0.52, fBase + 0.43, -d * 0.24);
            bindInspectable(counter, 'interior');
            layerGroups.interior.add(counter);
          }
        }
      }

      // 4. Roof Assembly (Flat / Japanese / Thai / Insulated Metal)
      if (maxVisibleFloor === floors) {
        const topY = baseFloorY + floors * floorH;
        const topSlab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, slabT, d + 0.16), slabMat);
        topSlab.position.set(0, topY + slabT / 2, 0);
        topSlab.castShadow = true;
        layerGroups.roof.add(topSlab);

        if (g.roof === 'flat') {
          const pH = 0.72;
          const pFront = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, pH * 0.75, 0.18), facadeMat);
          pFront.position.set(0, topY + slabT + (pH * 0.75) / 2, d / 2);
          pFront.castShadow = true;
          bindInspectable(pFront, 'roof');
          layerGroups.roof.add(pFront);

          const pBack = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, pH, 0.18), wallMat);
          pBack.position.set(0, topY + slabT + pH / 2, -d / 2);
          layerGroups.roof.add(pBack);

          [-1, 1].forEach((side) => {
            const pSide = new THREE.Mesh(new THREE.BoxGeometry(0.18, pH, d + 0.2), wallMat);
            pSide.position.set(side * (w / 2), topY + slabT + pH / 2, 0);
            layerGroups.roof.add(pSide);
          });
        } else if (g.roof === 'japanese') {
          // 4-slope hipped Japanese roof
          const overhang = 0.65;
          const rw = w + overhang * 2;
          const rd = d + overhang * 2;
          const rh = Math.min(2.1, Math.max(1.2, Math.min(rw, rd) * 0.22));
          const hipGeo = new THREE.ConeGeometry(Math.SQRT1_2, rh, 4);
          hipGeo.rotateY(Math.PI / 4);
          hipGeo.scale(rw, 1, rd);
          const hipMesh = new THREE.Mesh(hipGeo, roofMat);
          hipMesh.position.set(0, topY + slabT + rh / 2, 0);
          hipMesh.castShadow = true;
          hipMesh.receiveShadow = true;
          bindInspectable(hipMesh, 'roof');
          layerGroups.roof.add(hipMesh);
        } else {
          // Pitched Thai / Metal gable roof
          const overhang = 0.5;
          const ridgeH = g.roof === 'thai'
            ? Math.min(2.7, Math.max(1.5, w * 0.30))
            : Math.min(1.5, Math.max(0.85, w * 0.16));
          const halfW = (w + overhang * 2) / 2;
          const roofLen = d + overhang * 2;

          const shape = new THREE.Shape();
          shape.moveTo(-halfW, 0);
          shape.lineTo(halfW, 0);
          shape.lineTo(0, ridgeH);
          shape.closePath();

          const geo = new THREE.ExtrudeGeometry(shape, { depth: roofLen, bevelEnabled: false });
          geo.translate(0, 0, -roofLen / 2);
          const pitched = new THREE.Mesh(geo, roofMat);
          pitched.position.set(0, topY + slabT, 0);
          pitched.castShadow = true;
          pitched.receiveShadow = true;
          bindInspectable(pitched, 'roof');
          layerGroups.roof.add(pitched);
        }
      }

      // 5. Toggleable Scaffolding & Construction Safety Markers
      const totalH = baseFloorY + maxVisibleFloor * floorH + (maxVisibleFloor === floors ? 1.4 : 0);
      const scafMat = new THREE.MeshStandardMaterial({
        color: 0xd97706,
        roughness: 0.45,
        metalness: 0.55
      });
      const safetyNetMat = new THREE.MeshStandardMaterial({
        color: 0x0d9488,
        roughness: 0.85,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide
      });

      const scafW = w + 1.3;
      const scafD = d + 1.3;
      const poles = [
        [-scafW / 2, -scafD / 2], [0, -scafD / 2], [scafW / 2, -scafD / 2],
        [-scafW / 2, scafD / 2],  [0, scafD / 2],  [scafW / 2, scafD / 2],
        [-scafW / 2, 0], [scafW / 2, 0]
      ];
      poles.forEach(([px, pz], idx) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, totalH, 8), scafMat);
        pole.position.set(px, totalH / 2, pz);
        if (idx === 0) bindInspectable(pole, 'scaffolding');
        layerGroups.scaffolding.add(pole);
      });

      for (let f = 0; f < maxVisibleFloor; f++) {
        const yBar = baseFloorY + (f + 0.65) * floorH;
        const barF = new THREE.Mesh(new THREE.BoxGeometry(scafW, 0.05, 0.05), scafMat);
        barF.position.set(0, yBar, scafD / 2);
        layerGroups.scaffolding.add(barF);

        const netF = new THREE.Mesh(new THREE.PlaneGeometry(scafW, floorH * 0.82), safetyNetMat);
        netF.position.set(0, baseFloorY + (f + 0.5) * floorH, scafD / 2);
        layerGroups.scaffolding.add(netF);
      }

      syncLayerVisibility();
      setCameraPreset(appState.view3D.cameraPreset, false);
    }

    function syncLayerVisibility() {
      Object.entries(appState.view3D.layers).forEach(([k, vis]) => {
        if (layerGroups[k]) {
          layerGroups[k].visible = !!vis;
        }
      });
    }

    function setCameraPreset(preset, smooth = true) {
      appState.view3D.cameraPreset = preset;
      if (!threeReady || !camera) return;

      const activeFloors = appState.view3D.floorSlice === 'all'
        ? appState.geo.floors
        : Math.min(appState.geo.floors, parseInt(appState.view3D.floorSlice, 10) || appState.geo.floors);

      const totalH = Math.max(3.6, activeFloors * appState.geo.floorHeight);
      const centerY = totalH * 0.45;
      const maxSpan = Math.max(appState.geo.width, appState.geo.depth, totalH, 11);
      const dist = maxSpan * 1.45;

      const target = new THREE.Vector3(0, centerY, 0);
      let pos = new THREE.Vector3(dist * 0.86, centerY + dist * 0.62, dist * 0.96);

      if (preset === 'front') {
        pos = new THREE.Vector3(0, centerY + 1.2, dist * 1.22);
      } else if (preset === 'section') {
        pos = new THREE.Vector3(dist * 1.18, centerY + 1.8, 0.05);
      } else if (preset === 'top') {
        pos = new THREE.Vector3(0.01, centerY + dist * 1.5, 0.01);
      } else if (preset === 'interior') {
        pos = new THREE.Vector3(dist * 0.55, centerY + dist * 0.72, dist * 0.62);
      }

      if (smooth) {
        cameraLerp = {
          fromPos: camera.position.clone(),
          toPos: pos,
          fromTarget: controls ? controls.target.clone() : target.clone(),
          toTarget: target,
          t: 0
        };
      } else {
        cameraLerp = null;
        camera.position.copy(pos);
        if (controls) {
          controls.target.copy(target);
          controls.update();
        } else {
          camera.lookAt(target);
        }
      }

      document.querySelectorAll('.cam-btn').forEach((btn) => {
        const active = btn.dataset.cam === preset;
        btn.className = active
          ? 'cam-btn px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-teal-700 text-white transition cursor-pointer'
          : 'cam-btn px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer';
      });
    }

    function renderLoop() {
      requestAnimationFrame(renderLoop);
      if (!threeReady || !renderer || !scene || !camera) return;

      if (cameraLerp) {
        cameraLerp.t = Math.min(1, cameraLerp.t + 0.06);
        const ease = 1 - Math.pow(1 - cameraLerp.t, 3);
        camera.position.lerpVectors(cameraLerp.fromPos, cameraLerp.toPos, ease);
        if (controls) {
          controls.target.lerpVectors(cameraLerp.fromTarget, cameraLerp.toTarget, ease);
        } else {
          camera.lookAt(cameraLerp.toTarget);
        }
        if (cameraLerp.t >= 1) cameraLerp = null;
      }

      if (controls) controls.update();
      renderer.render(scene, camera);
    }

    /**
     * =========================================================================
     * 6. SCENARIO COMPARISON (A/B/C) & EXPORT REPORT
     * =========================================================================
     */
    function renderCompareModal() {
      const grid = document.getElementById('compare-grid');
      if (!grid) return;

      grid.innerHTML = ['A', 'B', 'C'].map((slot) => {
        const snap = appState.scenarios[slot];
        if (!snap) {
          return `
            <div class="p-4 rounded-2xl border-2 border-dashed border-slate-300 bg-white flex flex-col items-center justify-center text-center min-h-[220px]">
              <span class="text-sm font-bold text-slate-400 mb-1">Phương án ${slot} (Trống)</span>
              <p class="text-xs text-slate-500">Nhấn nút "Lưu hiện tại vào Phương án ${slot}" phía trên để chốt mốc so sánh.</p>
            </div>
          `;
        }
        return `
          <div class="p-4 rounded-2xl border border-slate-200 bg-white shadow-xs flex flex-col justify-between space-y-3">
            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <span class="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-teal-100 text-teal-900">Phương án ${slot}</span>
                <span class="text-[11px] text-slate-400">${snap.timestamp}</span>
              </div>
              <div class="text-xs font-bold text-slate-900">${snap.client}</div>
              <div class="text-lg font-extrabold text-amber-600 tabular-nums">${formatVND(snap.grandTotal)}</div>
              <div class="text-[11px] text-slate-600 space-y-1 border-t border-slate-100 pt-2">
                <div>Quy mô: <strong>${snap.width}×${snap.depth}m · ${snap.floors} tầng</strong> (${formatNum(snap.totalArea, 1)} m² QĐ)</div>
                <div>Móng / Mái: <strong>${snap.fndLabel} · ${snap.roofLabel}</strong></div>
                <div>Phần thô: <strong>${formatVND(snap.roughTotal)}</strong></div>
                <div>Hoàn thiện: <strong>${formatVND(snap.finishTotal)}</strong></div>
                <div>Tạp dụng cụ: <strong>${formatVND(snap.sundriesTotal)}</strong></div>
                <div>Nhân công: <strong>${formatVND(snap.laborTotal)}</strong></div>
              </div>
            </div>
            <button type="button" data-load-slot="${slot}" class="load-slot-btn w-full py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white cursor-pointer">
              Nạp phương án ${slot} lên 3D
            </button>
          </div>
        `;
      }).join('');

      grid.querySelectorAll('.load-slot-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const s = appState.scenarios[btn.dataset.loadSlot];
          if (!s) return;
          Object.assign(appState.brief, s.rawState.brief);
          Object.assign(appState.geo, s.rawState.geo);
          Object.assign(appState.rooms, s.rawState.rooms);
          Object.assign(appState.materials, s.rawState.materials);
          Object.assign(appState.labor, s.rawState.labor);
          syncInputsFromAppState();
          updateAll(true);
          document.getElementById('compare-modal').classList.add('hidden');
          showToast(`Đã nạp Phương án ${btn.dataset.loadSlot}`);
        });
      });
    }

    function generateReportText() {
      const calc = computeFullEstimate();
      const lines = [
        '========================================================================',
        'HỒ SƠ THIẾT KẾ KIẾN TRÚC 3D & BẢNG DỰ TOÁN VẬT TƯ XÂY DỰNG CHI TIẾT',
        '========================================================================',
        `Khách hàng / Dự án : ${appState.brief.client}`,
        `Phong cách & Mục đích: ${appState.brief.style} · ${appState.brief.purpose}`,
        `Ngân sách mục tiêu : ${formatVND(appState.brief.budget)}`,
        `Quy mô công trình  : ${appState.geo.width}m × ${appState.geo.depth}m · ${appState.geo.floors} tầng (Cao tầng ${appState.geo.floorHeight}m)`,
        `Kết cấu Móng / Mái : ${(FOUNDATION_META[appState.geo.foundation] || FOUNDATION_META.coc).label} · ${(ROOF_META[appState.geo.roof] || ROOF_META.japanese).label}`,
        `Công năng bố trí   : ${appState.rooms.bedrooms} Phòng ngủ, ${appState.rooms.wc} WC${appState.rooms.hasLiving ? ', Phòng khách' : ''}${appState.rooms.hasKitchen ? ', Bếp + Ăn' : ''}${appState.rooms.hasWorship ? ', Phòng thờ/Sân phơi' : ''}`,
        `Tổng DT quy đổi    : ${formatNum(calc.totalConvertedArea, 1)} m²`,
        '------------------------------------------------------------------------',
        'TỔNG HỢP CHI PHÍ DỰ KIẾN:',
        `1. Vật tư phần thô              : ${formatVND(calc.roughTotal)}`,
        `2. Vật tư hoàn thiện & M&E      : ${formatVND(calc.finishTotal)}`,
        `3. Tạp dụng cụ & Vật tư phụ     : ${formatVND(calc.sundriesTotal)}`,
        `4. Nhân công & Vận chuyển       : ${formatVND(calc.laborTotal)}`,
        `=> TỔNG CỘNG DỰ TOÁN            : ${formatVND(calc.grandTotal)} (${formatVND(calc.costPerM2)}/m² quy đổi)`,
        '------------------------------------------------------------------------',
        'CHI TIẾT BÓC TÁCH KHỐI LƯỢNG & ĐƠN GIÁ:'
      ];

      calc.boqItems.forEach((item, idx) => {
        lines.push(
          `${String(idx + 1).padStart(2, '0')}. [${item.catLabel}] ${item.name} (${item.spec}) | KL: ${formatNum(item.qty, item.decimals)} ${item.unit} | ĐG: ${formatVND(item.unitPrice)} | TT: ${formatVND(item.total)}`
        );
      });

      lines.push('========================================================================');
      return lines.join('\n');
    }

    function syncInputsFromAppState() {
      document.getElementById('brief-client').value = appState.brief.client;
      document.getElementById('brief-budget').value = appState.brief.budget;
      document.getElementById('brief-style').value = appState.brief.style;
      document.getElementById('brief-purpose').value = appState.brief.purpose;
      document.getElementById('req-heat').checked = appState.brief.reqHeat;
      document.getElementById('req-sound').checked = appState.brief.reqSound;
      document.getElementById('req-garden').checked = appState.brief.reqGarden;
      document.getElementById('req-rough-opt').checked = appState.brief.reqRoughOpt;

      document.getElementById('geo-width').value = appState.geo.width;
      document.getElementById('geo-depth').value = appState.geo.depth;
      document.getElementById('geo-floors').value = appState.geo.floors;
      document.getElementById('geo-floor-height').value = appState.geo.floorHeight;
      document.getElementById('geo-yard').value = appState.geo.yard;
      document.getElementById('geo-balcony').value = appState.geo.balcony;
      document.getElementById('geo-foundation').value = appState.geo.foundation;
      document.getElementById('geo-roof').value = appState.geo.roof;

      document.getElementById('room-bedrooms').value = appState.rooms.bedrooms;
      document.getElementById('room-wc').value = appState.rooms.wc;
      document.getElementById('room-living').checked = appState.rooms.hasLiving;
      document.getElementById('room-kitchen').checked = appState.rooms.hasKitchen;
      document.getElementById('room-worship').checked = appState.rooms.hasWorship;

      document.getElementById('inp-labor-rough').value = appState.labor.roughPerM2;
      document.getElementById('inp-labor-finish').value = appState.labor.finishPerM2;
      document.getElementById('sel-logistics').value = String(appState.labor.logisticsMult);
      document.getElementById('inp-wastage').value = appState.labor.wastagePercent;
    }

    function applyQuickPreset(presetKey) {
      const p = PRESET_TEMPLATES[presetKey];
      if (!p) return;

      appState.brief = {
        client: p.client,
        budget: p.budget,
        style: p.style,
        purpose: p.purpose,
        reqHeat: p.reqHeat,
        reqSound: p.reqSound,
        reqGarden: p.reqGarden,
        reqRoughOpt: p.reqRoughOpt
      };
      appState.geo = {
        width: p.width,
        depth: p.depth,
        floors: p.floors,
        floorHeight: p.floorHeight,
        yard: p.yard,
        balcony: p.balcony,
        foundation: p.foundation,
        roof: p.roof
      };
      appState.rooms = {
        bedrooms: p.bedrooms,
        wc: p.wc,
        hasLiving: p.hasLiving,
        hasKitchen: p.hasKitchen,
        hasWorship: p.hasWorship
      };
      appState.materials = { ...p.materials };
      appState.view3D.floorSlice = 'all';
      document.getElementById('select-floor-slice').value = 'all';

      syncInputsFromAppState();
      updateAll(true);
      showToast(`Đã áp dụng mẫu: ${p.name}`);
    }

    /**
     * =========================================================================
     * 7. EVENT LISTENERS & INITIALIZATION
     * =========================================================================
     */
    function bindAllEvents() {
      // Quick Presets
      document.getElementById('select-quick-preset').addEventListener('change', (e) => {
        applyQuickPreset(e.target.value);
      });

      // 4 Right Panel Tabs
      document.querySelectorAll('.studio-tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const targetId = btn.dataset.tab;
          appState.activeTab = targetId;

          document.querySelectorAll('.studio-tab-btn').forEach((b) => {
            const active = b.dataset.tab === targetId;
            b.className = active
              ? 'studio-tab-btn py-2 px-1.5 rounded-xl text-[11px] sm:text-xs font-bold bg-white text-teal-800 shadow-xs transition cursor-pointer text-center leading-tight'
              : 'studio-tab-btn py-2 px-1.5 rounded-xl text-[11px] sm:text-xs font-semibold text-slate-600 hover:text-slate-900 transition cursor-pointer text-center leading-tight';
          });

          document.querySelectorAll('.studio-tab-panel').forEach((panel) => {
            if (panel.id === targetId) panel.classList.remove('hidden');
            else panel.classList.add('hidden');
          });
        });
      });

      // Client Brief Inputs
      document.getElementById('brief-client').addEventListener('input', (e) => {
        appState.brief.client = e.target.value;
      });
      document.getElementById('brief-budget').addEventListener('input', (e) => {
        const v = parseFloat(e.target.value);
        if (!Number.isNaN(v) && v >= 0) {
          appState.brief.budget = v;
          updateAll(false);
        }
      });
      document.getElementById('brief-style').addEventListener('change', (e) => {
        appState.brief.style = e.target.value;
        if (e.target.value === 'Mái Nhật') {
          appState.geo.roof = 'japanese';
          document.getElementById('geo-roof').value = 'japanese';
          updateAll(true);
        }
      });
      document.getElementById('brief-purpose').addEventListener('change', (e) => {
        appState.brief.purpose = e.target.value;
      });
      document.getElementById('req-heat').addEventListener('change', (e) => {
        appState.brief.reqHeat = e.target.checked;
        updateAll(false);
      });
      document.getElementById('req-sound').addEventListener('change', (e) => {
        appState.brief.reqSound = e.target.checked;
        if (e.target.checked && appState.materials.doors === 'alu_basic') {
          appState.materials.doors = 'xingfa_8mm';
        }
        updateAll(true);
      });
      document.getElementById('req-garden').addEventListener('change', (e) => {
        appState.brief.reqGarden = e.target.checked;
        updateAll(true);
      });
      document.getElementById('req-rough-opt').addEventListener('change', (e) => {
        appState.brief.reqRoughOpt = e.target.checked;
        if (e.target.checked) {
          appState.materials.concrete = 'hand_mix';
          appState.materials.rebar = 'std_steel';
        }
        updateAll(true);
      });

      // Geometry Sliders & Selects
      const bindRange = (id, key, rebuild = true) => {
        document.getElementById(id).addEventListener('input', (e) => {
          appState.geo[key] = parseFloat(e.target.value);
          updateAll(rebuild);
        });
      };
      bindRange('geo-width', 'width', true);
      bindRange('geo-depth', 'depth', true);
      bindRange('geo-floor-height', 'floorHeight', true);
      bindRange('geo-yard', 'yard', true);
      bindRange('geo-balcony', 'balcony', true);

      document.getElementById('geo-floors').addEventListener('input', (e) => {
        appState.geo.floors = parseInt(e.target.value, 10);
        updateAll(true);
      });
      document.getElementById('geo-foundation').addEventListener('change', (e) => {
        appState.geo.foundation = e.target.value;
        updateAll(true);
      });
      document.getElementById('geo-roof').addEventListener('change', (e) => {
        appState.geo.roof = e.target.value;
        updateAll(true);
      });

      // Room Configurator
      document.getElementById('room-bedrooms').addEventListener('input', (e) => {
        appState.rooms.bedrooms = Math.max(1, parseInt(e.target.value, 10) || 1);
        updateAll(true);
      });
      document.getElementById('room-wc').addEventListener('input', (e) => {
        appState.rooms.wc = Math.max(1, parseInt(e.target.value, 10) || 1);
        updateAll(true);
      });
      document.getElementById('room-living').addEventListener('change', (e) => {
        appState.rooms.hasLiving = e.target.checked;
        updateAll(true);
      });
      document.getElementById('room-kitchen').addEventListener('change', (e) => {
        appState.rooms.hasKitchen = e.target.checked;
        updateAll(true);
      });
      document.getElementById('room-worship').addEventListener('change', (e) => {
        appState.rooms.hasWorship = e.target.checked;
        updateAll(true);
      });

      // Labor & Logistics
      document.getElementById('inp-labor-rough').addEventListener('input', (e) => {
        appState.labor.roughPerM2 = Math.max(0, parseFloat(e.target.value) || 0);
        updateAll(false);
      });
      document.getElementById('inp-labor-finish').addEventListener('input', (e) => {
        appState.labor.finishPerM2 = Math.max(0, parseFloat(e.target.value) || 0);
        updateAll(false);
      });
      document.getElementById('sel-logistics').addEventListener('change', (e) => {
        appState.labor.logisticsMult = parseFloat(e.target.value) || 1.0;
        updateAll(false);
      });
      document.getElementById('inp-wastage').addEventListener('input', (e) => {
        appState.labor.wastagePercent = Math.max(0, parseFloat(e.target.value) || 0);
        updateAll(false);
      });

      // BOQ Category Filters
      document.querySelectorAll('.boq-filter-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          appState.boqFilter = btn.dataset.boqFilter;
          document.querySelectorAll('.boq-filter-btn').forEach((b) => {
            const active = b.dataset.boqFilter === appState.boqFilter;
            b.className = active
              ? 'boq-filter-btn px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-900 text-white cursor-pointer'
              : 'boq-filter-btn px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 text-slate-700 cursor-pointer';
          });
          updateAll(false);
        });
      });

      // 3D Camera & Slice Controls
      document.querySelectorAll('.cam-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          setCameraPreset(btn.dataset.cam, true);
        });
      });

      document.getElementById('select-floor-slice').addEventListener('change', (e) => {
        appState.view3D.floorSlice = e.target.value;
        rebuildHouse3D(computeFullEstimate());
      });

      // Floating Inspection Mode Buttons
      document.getElementById('btn-toggle-xray').addEventListener('click', (e) => {
        appState.view3D.xray = !appState.view3D.xray;
        e.target.className = appState.view3D.xray
          ? 'px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-sky-600 text-white border border-sky-500 shadow-sm transition cursor-pointer'
          : 'px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-white/90 hover:bg-white text-slate-800 border border-slate-200 shadow-sm backdrop-blur-xs transition cursor-pointer';
        rebuildHouse3D(computeFullEstimate());
      });

      document.getElementById('btn-toggle-wireframe').addEventListener('click', (e) => {
        appState.view3D.wireframe = !appState.view3D.wireframe;
        e.target.className = appState.view3D.wireframe
          ? 'px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-900 text-amber-300 border border-slate-700 shadow-sm transition cursor-pointer'
          : 'px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-white/90 hover:bg-white text-slate-800 border border-slate-200 shadow-sm backdrop-blur-xs transition cursor-pointer';
        rebuildHouse3D(computeFullEstimate());
      });

      document.getElementById('btn-toggle-scaffolding').addEventListener('click', (e) => {
        appState.view3D.layers.scaffolding = !appState.view3D.layers.scaffolding;
        const on = appState.view3D.layers.scaffolding;
        e.target.textContent = `Giàn giáo: ${on ? 'Bật' : 'Tắt'}`;
        e.target.className = on
          ? 'px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-amber-600 text-white border border-amber-500 shadow-sm transition cursor-pointer'
          : 'px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-white/90 text-slate-700 border border-slate-200 shadow-sm transition cursor-pointer';
        const chk = document.querySelector('.layer-chk[data-layer="scaffolding"]');
        if (chk) chk.checked = on;
        syncLayerVisibility();
      });

      document.getElementById('btn-toggle-interior').addEventListener('click', (e) => {
        appState.view3D.layers.interior = !appState.view3D.layers.interior;
        const on = appState.view3D.layers.interior;
        e.target.textContent = `Nội thất: ${on ? 'Bật' : 'Tắt'}`;
        e.target.className = on
          ? 'px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-teal-700 text-white border border-teal-600 shadow-sm transition cursor-pointer'
          : 'px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-white/90 text-slate-700 border border-slate-200 shadow-sm transition cursor-pointer';
        const chk = document.querySelector('.layer-chk[data-layer="interior"]');
        if (chk) chk.checked = on;
        syncLayerVisibility();
      });

      document.querySelectorAll('.layer-chk').forEach((chk) => {
        chk.addEventListener('change', (e) => {
          const layerKey = e.target.dataset.layer;
          appState.view3D.layers[layerKey] = e.target.checked;
          if (layerKey === 'scaffolding') {
            const b = document.getElementById('btn-toggle-scaffolding');
            if (b) b.textContent = `Giàn giáo: ${e.target.checked ? 'Bật' : 'Tắt'}`;
          }
          if (layerKey === 'interior') {
            const b = document.getElementById('btn-toggle-interior');
            if (b) b.textContent = `Nội thất: ${e.target.checked ? 'Bật' : 'Tắt'}`;
          }
          syncLayerVisibility();
        });
      });

      document.getElementById('btn-retry-webgl').addEventListener('click', () => {
        initThreeEngine();
      });

      // Scenario Comparison Modal
      document.getElementById('btn-open-compare').addEventListener('click', () => {
        renderCompareModal();
        document.getElementById('compare-modal').classList.remove('hidden');
      });
      document.getElementById('btn-close-compare').addEventListener('click', () => {
        document.getElementById('compare-modal').classList.add('hidden');
      });

      document.querySelectorAll('.save-slot-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const slot = btn.dataset.saveSlot;
          const calc = computeFullEstimate();
          appState.scenarios[slot] = {
            timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
            client: appState.brief.client,
            width: appState.geo.width,
            depth: appState.geo.depth,
            floors: appState.geo.floors,
            fndLabel: (FOUNDATION_META[appState.geo.foundation] || FOUNDATION_META.coc).label,
            roofLabel: (ROOF_META[appState.geo.roof] || ROOF_META.japanese).label,
            totalArea: calc.totalConvertedArea,
            roughTotal: calc.roughTotal,
            finishTotal: calc.finishTotal,
            sundriesTotal: calc.sundriesTotal,
            laborTotal: calc.laborTotal,
            grandTotal: calc.grandTotal,
            rawState: {
              brief: { ...appState.brief },
              geo: { ...appState.geo },
              rooms: { ...appState.rooms },
              materials: { ...appState.materials },
              labor: { ...appState.labor }
            }
          };
          renderCompareModal();
          showToast(`Đã lưu phương án hiện tại vào khe ${slot}`);
        });
      });

      // Export Report Modal
      document.getElementById('btn-open-report').addEventListener('click', () => {
        document.getElementById('report-preview-text').textContent = generateReportText();
        document.getElementById('report-modal').classList.remove('hidden');
      });
      document.getElementById('btn-close-report').addEventListener('click', () => {
        document.getElementById('report-modal').classList.add('hidden');
      });

      document.getElementById('btn-copy-report').addEventListener('click', () => {
        const txt = document.getElementById('report-preview-text').textContent;
        const ta = document.createElement('textarea');
        ta.value = txt;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        showToast('Đã sao chép báo cáo dự toán vào bộ nhớ tạm');
      });

      document.getElementById('btn-download-txt').addEventListener('click', () => {
        const txt = document.getElementById('report-preview-text').textContent;
        const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'du-toan-kien-truc-3d.txt';
        a.click();
        URL.revokeObjectURL(url);
      });

      document.getElementById('btn-download-html').addEventListener('click', () => {
        const txt = document.getElementById('report-preview-text').textContent
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
        const htmlDoc = `<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><title>Hồ Sơ Dự Toán 3D</title><style>body{font-family:monospace;padding:24px;line-height:1.5;color:#0f172a;}</style></head><body><pre>${txt}</pre></body></html>`;
        const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'ho-so-du-toan-kien-truc.html';
        a.click();
        URL.revokeObjectURL(url);
      });

      document.getElementById('btn-print-report').addEventListener('click', () => {
        window.print();
      });
    }

    window.addEventListener('DOMContentLoaded', () => {
      bindAllEvents();
      updateAll(false);
      initThreeEngine();
      renderLoop();

      // Secondary safety check if CDN script settled slightly after DOMContentLoaded
      if (!threeReady) {
        setTimeout(() => {
          if (!threeReady) initThreeEngine();
        }, 450);
      }
    });
