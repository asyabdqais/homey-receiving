/**
 * Ilustrasi vektor arsitektur flat monoline fasad kafe modern HOMEY.
 * Murni visual (tanpa teks apa pun) dengan stroke #224E34 / #2F4F4F
 * serta aksen pastel sage (#DCE6D5), peach (#F4D5C6), dan krem hangat (#F6E9C9).
 */
export function IlustrasiKafeHomey({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 640 640"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Latar lengkung arsitektural lembut */}
      <path
        d="M84 544V268C84 146.497 182.497 48 304 48H336C457.503 48 556 146.497 556 268V544H84Z"
        fill="#F2F3EB"
        fillOpacity="0.65"
      />

      {/* Matahari pastel krem hangat */}
      <circle cx="486" cy="134" r="42" fill="#F6E9C9" />

      {/* Awan monoline minimalis */}
      <path
        d="M126 146H194C202 146 208 140 208 133C208 126.5 202.8 121.2 196.2 120.4C193.6 110.2 184.4 103 173.5 103C161.2 103 151.1 112.4 150.1 124.5C148.5 123.8 146.8 123.5 145 123.5C138.9 123.5 134 128.4 134 134.5C134 135 134 135.4 134.1 135.8C129.4 136.6 126 140.9 126 146Z"
        fill="#FFFFFF"
        stroke="#224E34"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M412 104H456C461.5 104 466 99.7 466 94.5C466 89.6 462.1 85.6 457.1 85.1C455.2 78.2 448.9 73 441.4 73C433.2 73 426.4 79.2 425.6 87.2C424.5 86.9 423.4 86.7 422.2 86.7C417.7 86.7 414 90.4 414 94.9C414 95.3 414 95.7 414.1 96C412.8 97.6 412 100.7 412 104Z"
        fill="#FFFFFF"
        stroke="#2F4F4F"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Jalur trotoar bawah */}
      <rect
        x="68"
        y="544"
        width="504"
        height="14"
        rx="7"
        fill="#DCE6D5"
        stroke="#224E34"
        strokeWidth="2.2"
      />

      {/* Sayap kanan kafe (area servis / penerimaan barang — dinding sage) */}
      <rect
        x="448"
        y="264"
        width="96"
        height="280"
        fill="#DCE6D5"
        stroke="#224E34"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Parapet atas sayap kanan */}
      <rect
        x="444"
        y="252"
        width="104"
        height="14"
        rx="3"
        fill="#FFFFFF"
        stroke="#224E34"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Jendela lengkung kecil sayap kanan */}
      <path
        d="M474 334V308C474 295.85 483.85 286 496 286C508.15 286 518 295.85 518 308V334H474Z"
        fill="#F6E9C9"
        stroke="#224E34"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <line
        x1="496"
        y1="286"
        x2="496"
        y2="334"
        stroke="#224E34"
        strokeWidth="1.8"
      />
      <line
        x1="470"
        y1="334"
        x2="522"
        y2="334"
        stroke="#224E34"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Pintu servis penerimaan barang */}
      <rect
        x="466"
        y="386"
        width="60"
        height="158"
        rx="4"
        fill="#FFFFFF"
        stroke="#224E34"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <rect
        x="476"
        y="398"
        width="40"
        height="52"
        rx="3"
        fill="#F6E9C9"
        stroke="#224E34"
        strokeWidth="1.8"
      />
      <line
        x1="476"
        y1="424"
        x2="516"
        y2="424"
        stroke="#224E34"
        strokeWidth="1.6"
      />
      <circle cx="478" cy="472" r="3" fill="#224E34" />

      {/* Bangunan utama kafe HOMEY (dua warna: dinding putih + wainscot sage) */}
      <rect
        x="112"
        y="186"
        width="336"
        height="358"
        fill="#FFFFFF"
        stroke="#224E34"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* Wainscot hijau sage di bagian bawah fasad */}
      <rect
        x="112"
        y="464"
        width="336"
        height="80"
        fill="#DCE6D5"
        stroke="#224E34"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Panel garis vertikal halus pada wainscot */}
      <line x1="148" y1="476" x2="148" y2="532" stroke="#224E34" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="184" y1="476" x2="184" y2="532" stroke="#224E34" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="220" y1="476" x2="220" y2="532" stroke="#224E34" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="256" y1="476" x2="256" y2="532" stroke="#224E34" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="292" y1="476" x2="292" y2="532" stroke="#224E34" strokeWidth="1.6" strokeLinecap="round" />

      {/* Mahkota atap / parapet bangunan utama */}
      <rect
        x="102"
        y="172"
        width="356"
        height="16"
        rx="4"
        fill="#DCE6D5"
        stroke="#224E34"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* Aksen atap bertingkat tipis */}
      <rect
        x="132"
        y="158"
        width="296"
        height="14"
        rx="3"
        fill="#FFFFFF"
        stroke="#224E34"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {/* Tiga jendela transom lengkung lantai atas */}
      <path
        d="M148 258V230C148 216.745 158.745 206 172 206C185.255 206 196 216.745 196 230V258H148Z"
        fill="#F6E9C9"
        stroke="#224E34"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <line x1="172" y1="206" x2="172" y2="258" stroke="#224E34" strokeWidth="1.7" />
      <line x1="148" y1="234" x2="196" y2="234" stroke="#224E34" strokeWidth="1.7" />

      <path
        d="M256 258V230C256 216.745 266.745 206 280 206C293.255 206 304 216.745 304 230V258H256Z"
        fill="#F6E9C9"
        stroke="#224E34"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <line x1="280" y1="206" x2="280" y2="258" stroke="#224E34" strokeWidth="1.7" />
      <line x1="256" y1="234" x2="304" y2="234" stroke="#224E34" strokeWidth="1.7" />

      <path
        d="M364 258V230C364 216.745 374.745 206 388 206C401.255 206 412 216.745 412 230V258H364Z"
        fill="#F6E9C9"
        stroke="#224E34"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <line x1="388" y1="206" x2="388" y2="258" stroke="#224E34" strokeWidth="1.7" />
      <line x1="364" y1="234" x2="412" y2="234" stroke="#224E34" strokeWidth="1.7" />

      {/* Plang bundar gantung kafe di sudut kiri (ikon daun/senyum abstrak, tanpa teks) */}
      <line
        x1="112"
        y1="230"
        x2="78"
        y2="230"
        stroke="#224E34"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <line
        x1="112"
        y1="246"
        x2="96"
        y2="230"
        stroke="#224E34"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle
        cx="84"
        cy="258"
        r="20"
        fill="#FFFFFF"
        stroke="#224E34"
        strokeWidth="2.2"
      />
      <circle cx="84" cy="258" r="13" fill="#DCE6D5" />
      <path
        d="M78 258C79.5 262.5 88.5 262.5 90 258"
        stroke="#224E34"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Kanopi kafe bergaris sage & putih */}
      <g>
        {/* Strip kanopi miring bergantian */}
        <polygon points="104,282 146,282 140,322 96,322" fill="#DCE6D5" stroke="#224E34" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="146,282 188,282 185,322 140,322" fill="#FFFFFF" stroke="#224E34" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="188,282 230,282 230,322 185,322" fill="#DCE6D5" stroke="#224E34" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="230,282 272,282 274,322 230,322" fill="#FFFFFF" stroke="#224E34" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="272,282 314,282 318,322 274,322" fill="#DCE6D5" stroke="#224E34" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="314,282 356,282 362,322 318,322" fill="#FFFFFF" stroke="#224E34" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="356,282 398,282 406,322 362,322" fill="#DCE6D5" stroke="#224E34" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="398,282 456,282 464,322 406,322" fill="#FFFFFF" stroke="#224E34" strokeWidth="2.2" strokeLinejoin="round" />

        {/* Rumbai bawah kanopi */}
        <path d="M96 322V330C96 335 104 338 118 338C132 338 140 335 140 330V322" fill="#DCE6D5" stroke="#224E34" strokeWidth="2.2" />
        <path d="M140 322V330C140 335 148 338 162.5 338C177 338 185 335 185 330V322" fill="#FFFFFF" stroke="#224E34" strokeWidth="2.2" />
        <path d="M185 322V330C185 335 193 338 207.5 338C222 338 230 335 230 330V322" fill="#DCE6D5" stroke="#224E34" strokeWidth="2.2" />
        <path d="M230 322V330C230 335 238 338 252 338C266 338 274 335 274 330V322" fill="#FFFFFF" stroke="#224E34" strokeWidth="2.2" />
        <path d="M274 322V330C274 335 282 338 296 338C310 338 318 335 318 330V322" fill="#DCE6D5" stroke="#224E34" strokeWidth="2.2" />
        <path d="M318 322V330C318 335 326 338 340 338C354 338 362 335 362 330V322" fill="#FFFFFF" stroke="#224E34" strokeWidth="2.2" />
        <path d="M362 322V330C362 335 370 338 384 338C398 338 406 335 406 330V322" fill="#DCE6D5" stroke="#224E34" strokeWidth="2.2" />
        <path d="M406 322V330C406 335 416 338 435 338C454 338 464 335 464 330V322" fill="#FFFFFF" stroke="#224E34" strokeWidth="2.2" />
      </g>

      {/* Jendela kaca etalase besar kiri */}
      <rect
        x="136"
        y="354"
        width="178"
        height="110"
        rx="6"
        fill="#F6E9C9"
        stroke="#224E34"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Lampu gantung hangat di balik jendela */}
      <line x1="184" y1="354" x2="184" y2="380" stroke="#2F4F4F" strokeWidth="2" />
      <path
        d="M170 396C170 387.163 176.268 380 184 380C191.732 380 198 387.163 198 396H170Z"
        fill="#F4D5C6"
        stroke="#224E34"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M180 396C180 398.5 181.8 400 184 400C186.2 400 188 398.5 188 396" fill="#FFFFFF" stroke="#224E34" strokeWidth="1.6" />

      <line x1="266" y1="354" x2="266" y2="384" stroke="#2F4F4F" strokeWidth="2" />
      <path
        d="M252 400C252 391.163 258.268 384 266 384C273.732 384 280 391.163 280 400H252Z"
        fill="#F4D5C6"
        stroke="#224E34"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M262 400C262 402.5 263.8 404 266 404C268.2 404 270 402.5 270 400" fill="#FFFFFF" stroke="#224E34" strokeWidth="1.6" />

      {/* Siluet meja bar & cangkir minimalis di dalam kaca */}
      <rect
        x="136"
        y="438"
        width="178"
        height="26"
        fill="#F4D5C6"
        fillOpacity="0.65"
        stroke="#224E34"
        strokeWidth="2"
      />
      {/* Cangkir & teko kopi monoline */}
      <rect x="164" y="424" width="16" height="14" rx="2" fill="#FFFFFF" stroke="#224E34" strokeWidth="1.8" />
      <path d="M180 427H183C184.657 427 186 428.343 186 430C186 431.657 184.657 433 183 433H180" stroke="#224E34" strokeWidth="1.8" />
      <path d="M248 438L252 418H268L272 438H248Z" fill="#DCE6D5" stroke="#224E34" strokeWidth="1.8" strokeLinejoin="round" />
      <rect x="282" y="426" width="14" height="12" rx="2" fill="#FFFFFF" stroke="#224E34" strokeWidth="1.8" />

      {/* Garis pantulan kaca diagonal & pembagi kusen */}
      <line x1="225" y1="354" x2="225" y2="464" stroke="#224E34" strokeWidth="2.2" />
      <line x1="150" y1="398" x2="174" y2="368" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
      <line x1="156" y1="406" x2="170" y2="389" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
      <line x1="286" y1="394" x2="302" y2="374" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />

      {/* Bak tanaman kecil di ambang jendela */}
      <rect
        x="148"
        y="464"
        width="154"
        height="16"
        rx="4"
        fill="#F4D5C6"
        stroke="#224E34"
        strokeWidth="2.2"
      />
      <path d="M168 464C166 454 174 449 178 456C182 448 190 454 186 464" fill="#DCE6D5" stroke="#224E34" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M214 464C212 452 222 447 226 455C231 447 238 453 234 464" fill="#DCE6D5" stroke="#224E34" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M264 464C262 454 270 449 274 456C279 449 286 454 282 464" fill="#DCE6D5" stroke="#224E34" strokeWidth="1.8" strokeLinejoin="round" />

      {/* Pintu masuk kaca melengkung */}
      <path
        d="M342 544V392C342 368.804 360.804 350 384 350C407.196 350 426 368.804 426 392V544H342Z"
        fill="#FFFFFF"
        stroke="#224E34"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* Panel kaca pintu */}
      <path
        d="M352 464V392C352 374.327 366.327 360 384 360C401.673 360 416 374.327 416 392V464H352Z"
        fill="#F6E9C9"
        stroke="#224E34"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Lampu gantung di atas pintu */}
      <line x1="384" y1="360" x2="384" y2="382" stroke="#2F4F4F" strokeWidth="1.8" />
      <path
        d="M372 394C372 387.373 377.373 382 384 382C390.627 382 396 387.373 396 394H372Z"
        fill="#F4D5C6"
        stroke="#224E34"
        strokeWidth="1.8"
      />
      {/* Panel bawah pintu sage */}
      <rect
        x="352"
        y="474"
        width="64"
        height="58"
        rx="3"
        fill="#DCE6D5"
        stroke="#224E34"
        strokeWidth="1.8"
      />
      {/* Gagang pintu */}
      <line
        x1="358"
        y1="454"
        x2="358"
        y2="482"
        stroke="#224E34"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      {/* Anak tangga pintu masuk */}
      <rect
        x="334"
        y="534"
        width="100"
        height="10"
        rx="2"
        fill="#FFFFFF"
        stroke="#224E34"
        strokeWidth="2.2"
      />

      {/* Lampu dinding luar di antara jendela dan pintu */}
      <line x1="322" y1="378" x2="332" y2="378" stroke="#224E34" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="328" cy="388" r="7" fill="#F6E9C9" stroke="#224E34" strokeWidth="1.8" />

      {/* Pot tanaman besar kiri (monstera / ficus monoline) */}
      <g>
        {/* Daun-daun pastel sage */}
        <path
          d="M90 486C74 470 64 446 72 426C86 436 96 458 94 486"
          fill="#DCE6D5"
          stroke="#224E34"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M96 486C94 458 98 428 112 412C120 432 116 462 102 486"
          fill="#8BA682"
          fillOpacity="0.45"
          stroke="#224E34"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M102 486C116 470 130 454 134 438C118 442 104 460 100 486"
          fill="#DCE6D5"
          stroke="#224E34"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line x1="94" y1="486" x2="80" y2="444" stroke="#224E34" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="99" y1="486" x2="108" y2="432" stroke="#224E34" strokeWidth="1.6" strokeLinecap="round" />
        {/* Pot keramik peach */}
        <path
          d="M72 496H122L115 544H79L72 496Z"
          fill="#F4D5C6"
          stroke="#224E34"
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        <rect
          x="68"
          y="486"
          width="58"
          height="10"
          rx="4"
          fill="#F4D5C6"
          stroke="#224E34"
          strokeWidth="2.3"
        />
      </g>

      {/* Pot tanaman ramping di sebelah kanan pintu */}
      <g>
        <path
          d="M440 496C434 476 432 454 440 442C446 456 446 476 444 496"
          fill="#DCE6D5"
          stroke="#224E34"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M446 496C452 476 458 460 464 452C456 468 452 482 448 496"
          fill="#8BA682"
          fillOpacity="0.45"
          stroke="#224E34"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <rect
          x="428"
          y="496"
          width="32"
          height="48"
          rx="6"
          fill="#F6E9C9"
          stroke="#224E34"
          strokeWidth="2.2"
        />
        <line x1="428" y1="508" x2="460" y2="508" stroke="#224E34" strokeWidth="1.8" />
      </g>

      {/* Elemen halus penerimaan barang: tumpukan 2 boks paket + troli minimalis di depan pintu servis */}
      <g>
        {/* Pegangan & rangka troli minimalis */}
        <path
          d="M558 438H568V536H500"
          stroke="#2F4F4F"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          cx="566"
          cy="536"
          r="9"
          fill="#DCE6D5"
          stroke="#224E34"
          strokeWidth="2.3"
        />
        <circle cx="566" cy="536" r="2.8" fill="#224E34" />

        {/* Boks paket bawah (krem hangat) */}
        <rect
          x="494"
          y="486"
          width="66"
          height="50"
          rx="5"
          fill="#F6E9C9"
          stroke="#224E34"
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        {/* Lakban tengah vertikal boks bawah */}
        <rect
          x="521"
          y="486"
          width="12"
          height="16"
          fill="#F4D5C6"
          stroke="#224E34"
          strokeWidth="1.8"
        />
        {/* Stiker resi geometris abstrak (tanpa teks) */}
        <rect
          x="503"
          y="508"
          width="18"
          height="14"
          rx="2"
          fill="#FFFFFF"
          stroke="#224E34"
          strokeWidth="1.6"
        />
        <line x1="507" y1="513" x2="517" y2="513" stroke="#224E34" strokeWidth="1.4" strokeLinecap="round" />
        <line x1="507" y1="517" x2="514" y2="517" stroke="#224E34" strokeWidth="1.4" strokeLinecap="round" />

        {/* Boks paket atas (peach lembut) */}
        <rect
          x="504"
          y="448"
          width="48"
          height="38"
          rx="5"
          fill="#F4D5C6"
          stroke="#224E34"
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        {/* Lakban tengah boks atas */}
        <rect
          x="523"
          y="448"
          width="10"
          height="13"
          fill="#F6E9C9"
          stroke="#224E34"
          strokeWidth="1.8"
        />
        <line x1="512" y1="474" x2="526" y2="474" stroke="#224E34" strokeWidth="1.6" strokeLinecap="round" />
      </g>

      {/* Aksen garis tanah dekoratif halus */}
      <line
        x1="48"
        y1="558"
        x2="592"
        y2="558"
        stroke="#224E34"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
