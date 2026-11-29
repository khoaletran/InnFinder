// mobile/src/components/room/FilterModal.tsx
import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, Pressable, Alert, TextInput, Modal } from "react-native";
import { Button, Chip } from "heroui-native";
import { Ionicons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import { useFilterStore } from "../../store/useFilterStore";
import { roomService } from "../../services/room.service";
import { AmenityResponse, CategoryResponse, RoomFilterRequest } from "../../types/room.types";

export interface FilterModalProps {
  visible: boolean;
  onClose: () => void;
  scopedFilter?: RoomFilterRequest;
  onScopedChange?: (value:RoomFilterRequest)=>void;
  onApply?: () => void;
}

const PRICE_PRESETS = [
  { label: "Tất cả", value: undefined },
  { label: "< 3 triệu", value: 3_000_000 },
  { label: "< 5 triệu", value: 5_000_000 },
  { label: "< 8 triệu", value: 8_000_000 },
  { label: "< 12 triệu", value: 12_000_000 },
];

const AREA_PRESETS = [
  { label: "Tất cả", value: undefined },
  { label: "< 20 m²", value: 20 },
  { label: "< 30 m²", value: 30 },
  { label: "< 45 m²", value: 45 },
  { label: "< 60 m²", value: 60 },
];

const PEOPLE_PRESETS = [
  { label: "Tất cả", value: undefined },
  { label: "1 người", value: 1 },
  { label: "2 người", value: 2 },
  { label: "3 người", value: 3 },
  { label: "4+ người", value: 4 },
];

export const FilterModal: React.FC<FilterModalProps> = ({
  visible,
  onClose,
  onApply, scopedFilter, onScopedChange,
}) => {
  const store=useFilterStore();
  const filter=scopedFilter ?? store.filter;
  const setFilter=onScopedChange ?? store.setFilter;
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [amenities, setAmenities] = useState<AmenityResponse[]>([]);

  const [minimums,setMinimums]=useState<Record<string,string>>({});
  const [sort,setSort]=useState('thoiGianDang:DESC');
  const lowerBounds=[
    ['minGia','Giá thuê từ (đ/tháng)'],['minDienTich','Diện tích từ (m²)'],
    ['minGiaDien','Giá điện từ (đ/kWh)'],['minGiaNuoc','Giá nước từ (đ)']
  ] as const;
  const [reputation,setReputation]=useState<number>();
  const [electric,setElectric]=useState('');
  const [water,setWater]=useState('');
  const [unit,setUnit]=useState<boolean>();
  // State cục bộ của modal (Chỉ nhận undefined nếu không lọc)
  const [selectedMaxPrice, setSelectedMaxPrice] = useState<number | undefined>(
    filter.maxGia,
  );
  const [selectedMaxArea, setSelectedMaxArea] = useState<number | undefined>(
    filter.maxDienTich,
  );
  const [selectedLpt, setSelectedLpt] = useState<string | undefined>(
    filter.maLpt,
  );
  const [selectedPeople, setSelectedPeople] = useState<number | undefined>(
    filter.soNguoi,
  );
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>(
    filter.dsTienIch || [],
  );

  useEffect(() => {
    roomService.getRoomTypes().then((res) => setCategories(res || [])).catch(()=>{});
    roomService.getAmenities().then((res) => setAmenities(res || [])).catch(()=>{});
  }, []);

  // Đồng bộ lại khi mở modal
  useEffect(() => {
    if (visible) {
      setMinimums(Object.fromEntries(lowerBounds.map(([key])=>[key,filter[key]?.toString()??''])));
      setSort((filter.sortBy??'thoiGianDang')+':'+(filter.sortDirection??'DESC'));
      setReputation(filter.minDiemUyTin);
      setElectric(filter.maxGiaDien?.toString() ?? '');
      setWater(filter.maxGiaNuoc?.toString() ?? '');
      setUnit(filter.nuocTheoNguoi);
      setSelectedMaxPrice(filter.maxGia);
      setSelectedMaxArea(filter.maxDienTich);
      setSelectedLpt(filter.maLpt);
      setSelectedPeople(filter.soNguoi);
      setSelectedAmenities(filter.dsTienIch || []);
    }
  }, [visible, filter]);

  const handleApply = () => {
    // CHỈ gán những gì người dùng thật sự chọn, không tự ép giá trị mặc định
    const [sortBy,direction]=sort.split(':');
    const maximums=[selectedMaxPrice,selectedMaxArea,electric?Number(electric):undefined,water?Number(water):undefined];
    if(lowerBounds.some(([key],i)=>minimums[key] && maximums[i]!==undefined && Number(minimums[key])>maximums[i]!)){
      Alert.alert('Kiểm tra bộ lọc','Mức tối thiểu phải nhỏ hơn hoặc bằng mức tối đa.'); return;
    }
    setFilter({
      minDiemUyTin:reputation,
      sortBy,sortDirection:direction==='ASC'?'ASC':'DESC',
      minGiaDien:minimums.minGiaDien?Number(minimums.minGiaDien):undefined,
      minGiaNuoc:minimums.minGiaNuoc?Number(minimums.minGiaNuoc):undefined,
      maxGiaDien: electric ? Number(electric) : undefined,
      maxGiaNuoc: water ? Number(water) : undefined,
      nuocTheoNguoi: unit,
      minGia: minimums.minGia?Number(minimums.minGia):undefined,
      maxGia: selectedMaxPrice,
      minDienTich: minimums.minDienTich?Number(minimums.minDienTich):undefined,
      maxDienTich: selectedMaxArea,
      maLpt: selectedLpt,
      soNguoi: selectedPeople,
      dsTienIch: selectedAmenities,
    });
    onClose();
    if (onApply) onApply();
  };

  const handleReset = () => {
    setSelectedMaxPrice(undefined);
    setSelectedMaxArea(undefined);
    setSelectedLpt(undefined);
    setSelectedPeople(undefined);
    setSelectedAmenities([]);
    setReputation(undefined);
    setMinimums({});setSort('thoiGianDang:DESC');
    setElectric(''); setWater(''); setUnit(undefined);
    if(onScopedChange) onScopedChange({}); else store.resetFilter();
  };

  const toggleAmenity = (id: string) => {
    if (selectedAmenities.includes(id)) {
      setSelectedAmenities(selectedAmenities.filter((item) => item !== id));
    } else {
      setSelectedAmenities([...selectedAmenities, id]);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <Pressable className="flex-1 bg-black/50 justify-end" onPress={onClose}>
        <Pressable
          className="bg-white rounded-t-3xl max-h-[85%] pb-6"
          onPress={(e) => e.stopPropagation()}
        >
          <View className="w-10 h-1 bg-slate-300 rounded-full self-center my-2.5" />

          {/* Header */}
          <View className="flex-row items-center justify-between px-5 py-2 border-b border-slate-100">
            <Text className="text-lg font-bold text-slate-800">
              Bộ lọc tìm kiếm
            </Text>
            <Pressable onPress={onClose} className="p-1">
              <Ionicons name="close-circle-outline" size={24} color="#64748B" />
            </Pressable>
          </View>

          <ScrollView
            className="px-5 py-4"
            showsVerticalScrollIndicator={false}
          >
            {/* 1. Khoảng giá */}
            <View className="flex-row items-center justify-between mb-2">
              <Text className="font-bold text-slate-800 text-base">
                Khoảng giá tối đa
              </Text>
              <Text className="text-teal-700 font-bold text-sm">
                {selectedMaxPrice
                  ? `≤ ${(selectedMaxPrice / 1_000_000).toFixed(1)} triệu`
                  : "Tất cả mức giá"}
              </Text>
            </View>
            <View className="flex-row flex-wrap gap-2 mb-2">
              {PRICE_PRESETS.map((p) => {
                const active = selectedMaxPrice === p.value;
                return (
                  <Chip
                    key={p.label}
                    variant={active ? "primary" : "secondary"}
                    color="default"
                    size="sm"
                    className={active ? "bg-teal-700" : ""}
                    onPress={() => setSelectedMaxPrice(p.value)}
                  >
                    <Chip.Label
                      className={
                        active
                          ? "text-white font-bold text-xs"
                          : "text-slate-600 text-xs"
                      }
                    >
                      {p.label}
                    </Chip.Label>
                  </Chip>
                );
              })}
            </View>
            <Slider
              minimumValue={1_000_000}
              maximumValue={15_000_000}
              step={500_000}
              value={selectedMaxPrice || 15_000_000}
              onValueChange={(val) => {
                if (val >= 15_000_000) setSelectedMaxPrice(undefined);
                else setSelectedMaxPrice(val);
              }}
              minimumTrackTintColor="#0D9488"
              maximumTrackTintColor="#E2E8F0"
              thumbTintColor="#0D9488"
              style={{ width: "100%", height: 36, marginBottom: 16 }}
            />

            <Text className="font-bold text-base mb-2">Chi phí điện nước tối đa</Text>
            <TextInput accessibilityLabel="Giá điện tối đa" keyboardType="number-pad" maxLength={10} value={electric} onChangeText={v=>setElectric(v.replace(/[^0-9]/g,''))} placeholder="Điện (đ/kWh)" className="p-3 mb-2 border border-slate-200 rounded-xl"/>
            <TextInput accessibilityLabel="Giá nước tối đa" keyboardType="number-pad" maxLength={10} value={water} onChangeText={v=>setWater(v.replace(/[^0-9]/g,''))} placeholder="Nước (đ)" className="p-3 mb-2 border border-slate-200 rounded-xl"/>
            <View className="flex-row flex-wrap gap-2 mb-4">{['Mọi cách tính','Theo m³','Theo người'].map((label,i)=>{
              const value=i===0?undefined:i===2;
              return <Text key={label} onPress={()=>setUnit(value)} style={{padding:8,color:unit===value?'#0f766e':'#475569',fontWeight:unit===value?'bold':'normal'}}>{label}</Text>;
            })}</View>
            {/* 2. Diện tích */}
            <View className="flex-row items-center justify-between mb-2">
              <Text className="font-bold text-slate-800 text-base">
                Diện tích tối đa
              </Text>
              <Text className="text-teal-700 font-bold text-sm">
                {selectedMaxArea
                  ? `≤ ${selectedMaxArea} m²`
                  : "Tất cả diện tích"}
              </Text>
            </View>
            <View className="flex-row flex-wrap gap-2 mb-2">
              {AREA_PRESETS.map((a) => {
                const active = selectedMaxArea === a.value;
                return (
                  <Chip
                    key={a.label}
                    variant={active ? "primary" : "secondary"}
                    color="default"
                    size="sm"
                    className={active ? "bg-teal-700" : ""}
                    onPress={() => setSelectedMaxArea(a.value)}
                  >
                    <Chip.Label
                      className={
                        active
                          ? "text-white font-bold text-xs"
                          : "text-slate-600 text-xs"
                      }
                    >
                      {a.label}
                    </Chip.Label>
                  </Chip>
                );
              })}
            </View>
            <Slider
              minimumValue={15}
              maximumValue={80}
              step={5}
              value={selectedMaxArea || 80}
              onValueChange={(val) => {
                if (val >= 80) setSelectedMaxArea(undefined);
                else setSelectedMaxArea(val);
              }}
              minimumTrackTintColor="#0D9488"
              maximumTrackTintColor="#E2E8F0"
              thumbTintColor="#0D9488"
              style={{ width: "100%", height: 36, marginBottom: 16 }}
            />

            {/* 3. Loại phòng */}
            <Text className="font-bold text-slate-800 text-base mb-2">
              Loại phòng
            </Text>
            <View className="flex-row flex-wrap gap-2 mb-4">
              {categories.map((cat) => {
                const isSelected = selectedLpt === cat.maLpt;
                return (
                  <Chip
                    key={cat.maLpt}
                    variant={isSelected ? "primary" : "secondary"}
                    color="default"
                    size="md"
                    className={isSelected ? "bg-teal-700" : ""}
                    onPress={() =>
                      setSelectedLpt(isSelected ? undefined : cat.maLpt)
                    }
                  >
                    <Chip.Label
                      className={
                        isSelected
                          ? "text-white font-bold text-xs"
                          : "text-slate-700 text-xs"
                      }
                    >
                      {cat.tenLoaiPhongTro}
                    </Chip.Label>
                  </Chip>
                );
              })}
            </View>

            {/* 4. Số người */}
            <Text className="font-bold text-slate-800 text-base mb-2">
              Số người ở
            </Text>
            <View className="flex-row flex-wrap gap-2 mb-4">
              {PEOPLE_PRESETS.map((p) => {
                const isSelected = selectedPeople === p.value;
                return (
                  <Chip
                    key={p.label}
                    variant={isSelected ? "primary" : "secondary"}
                    color="default"
                    size="sm"
                    className={isSelected ? "bg-teal-700" : ""}
                    onPress={() => setSelectedPeople(p.value)}
                  >
                    <Chip.Label
                      className={
                        isSelected
                          ? "text-white font-bold text-xs"
                          : "text-slate-700 text-xs"
                      }
                    >
                      {p.label}
                    </Chip.Label>
                  </Chip>
                );
              })}
            </View>

            <Text className="font-bold text-base mb-2">Mức tối thiểu</Text>
            {lowerBounds.map(([key,label])=><TextInput key={key} accessibilityLabel={label} placeholder={label} value={minimums[key]??''} onChangeText={v=>setMinimums(prev=>({...prev,[key]:v.replace(/[^0-9]/g,'')}))} keyboardType="number-pad" maxLength={10} className="p-3 mb-2 rounded-xl border border-slate-200"/>)}
            {!scopedFilter && <><Text className="font-bold text-base mb-2">Sắp xếp</Text><View className="flex-row flex-wrap gap-2 mb-4">{Object.entries({'thoiGianDang:DESC':'Mới nhất','giaThue:ASC':'Giá thấp','giaThue:DESC':'Giá cao','dienTich:DESC':'Diện tích lớn','giaDien:ASC':'Điện rẻ','giaNuoc:ASC':'Nước rẻ'}).map(([key,label])=><Text key={key} className="p-2" onPress={()=>setSort(key)} style={{color:sort===key?'#0f766e':'#475569',fontWeight:sort===key?'bold':'normal'}}>{label}</Text>)}</View></>}
            <Text className="font-bold text-base mb-2">Uy tín chủ trọ</Text>
            <View className="flex-row flex-wrap gap-2 mb-4">
              {[undefined,70,81,90].map(value=><Text key={value??'all'} className="p-2" onPress={()=>setReputation(value)} style={{color:reputation===value?'#0f766e':'#475569',fontWeight:reputation===value?'bold':'normal'}}>{value===undefined?'Tất cả':value+' điểm trở lên'}</Text>)}
            </View>
            {/* 5. Tiện ích */}
            <Text className="font-bold text-slate-800 text-base mb-2">
              Tiện ích
            </Text>
            <View className="flex-row flex-wrap gap-2 mb-8">
              {amenities.map((item) => {
                const isChecked = selectedAmenities.includes(item.maTienIch);
                return (
                  <Chip
                    key={item.maTienIch}
                    variant={isChecked ? "primary" : "secondary"}
                    color="default"
                    size="sm"
                    className={isChecked ? "bg-teal-700" : ""}
                    onPress={() => toggleAmenity(item.maTienIch)}
                  >
                    <Chip.Label
                      className={
                        isChecked
                          ? "text-white font-bold text-xs"
                          : "text-slate-600 text-xs"
                      }
                    >
                      {item.tenTienIch}
                    </Chip.Label>
                  </Chip>
                );
              })}
            </View>
          </ScrollView>

          {/* Footer */}
          <View className="flex-row items-center justify-between px-5 pt-3 border-t border-slate-100">
            <Button variant="ghost" size="md" onPress={handleReset}>
              <Button.Label className="text-slate-500 font-semibold text-sm">
                Xóa bộ lọc
              </Button.Label>
            </Button>

            <Button
              variant="primary"
              size="md"
              className="bg-teal-700"
              onPress={handleApply}
            >
              <Button.Label className="text-white font-bold text-sm">
                Áp dụng
              </Button.Label>
            </Button>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};
