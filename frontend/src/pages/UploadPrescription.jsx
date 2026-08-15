import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import keycloak from '../keycloak';

// Medication Card Component with Price Details
function MedicationCard({ med }) {
    const [details, setDetails] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const fetchDetails = async () => {
            if (!med.name) return;
            setLoading(true);
            try {
                const token = localStorage.getItem('token');
                const response = await fetch(`http://localhost:8081/api/medications/verify?name=${encodeURIComponent(med.name)}`, {
                    headers: {
                        'Authorization': 'Bearer ' + token
                    }
                });
                const data = await response.json();
                if (data.exists) {
                    setDetails(data.medication);
                }
            } catch (error) {
                console.error('Error fetching medication details:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchDetails();
    }, [med.name]);

    return (
        <div className="bg-white p-3 rounded-lg border border-gray-200 hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start">
                <div>
                    <p className="font-medium text-gray-800">{med.name}</p>
                    <p className="text-xs text-gray-500">{med.dosage} • {med.frequency}</p>
                </div>
                {loading && <span className="text-xs text-gray-400">Loading...</span>}
            </div>
            
            {details && (
                <div className="mt-2 pt-2 border-t border-gray-100 text-xs text-gray-600 grid grid-cols-2 gap-1">
                    {details.genericName && <p><span className="font-medium">Generic:</span> {details.genericName}</p>}
                    {details.manufacturer && <p><span className="font-medium">Mfr:</span> {details.manufacturer}</p>}
                    {details.unitPrice && (
                        <p className="text-green-600 font-medium col-span-2">
                            <span className="font-medium">Price:</span> {details.unitPrice}
                        </p>
                    )}
                    {details.strength && <p><span className="font-medium">Strength:</span> {details.strength}</p>}
                    {details.medicineType && <p><span className="font-medium">Type:</span> {details.medicineType}</p>}
                    {details.packageContainer && <p className="col-span-2"><span className="font-medium">Package:</span> {details.packageContainer}</p>}
                </div>
            )}
        </div>
    );
}

function UploadPrescription() {
    const [image, setImage] = useState(null);
    const [preview, setPreview] = useState(null);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const navigate = useNavigate();

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setImage(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setPreview(reader.result);
            };
            reader.readAsDataURL(file);
        }
    };

    const speakText = (text, language = 'bn') => {
        try {
            const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(text)}&tl=${language}&client=tw-ob`;
            const audio = new Audio(url);
            audio.play().catch(err => {
                console.error('Google TTS error:', err);
                if ('speechSynthesis' in window) {
                    window.speechSynthesis.cancel();
                    const utterance = new SpeechSynthesisUtterance(text);
                    utterance.lang = 'en-US';
                    utterance.rate = 0.9;
                    utterance.pitch = 1;
                    utterance.volume = 1;
                    window.speechSynthesis.speak(utterance);
                }
            });
        } catch (error) {
            console.error('TTS error:', error);
        }
    };

    const handleUpload = async () => {
        if (!image) {
            alert('Please select an image');
            return;
        }

        setLoading(true);
        const formData = new FormData();
        formData.append('image', image);
        
        const userData = localStorage.getItem('user');
        if (userData) {
            try {
                const user = JSON.parse(userData);
                const patientId = user.id || user.email || 'patient1';
                formData.append('patientId', patientId);
                formData.append('patientName', user.firstName || '');
                formData.append('patientPhone', user.phone || '');
            } catch (e) {
                formData.append('patientId', 'patient1');
            }
        } else {
            formData.append('patientId', 'patient1');
        }

        try {
            const response = await fetch('http://localhost:8081/api/prescriptions/upload', {
                method: 'POST',
                headers: {
                    'Authorization': 'Bearer ' + keycloak.token
                },
                body: formData
            });
            
            const data = await response.json();
            console.log('Upload result:', data);
            
            if (data.id || data.success === true) {
                setResult(data);
                alert('✅ Prescription uploaded successfully!');
                
                if (data.diseaseName && data.medications) {
                    let speechText = `প্রেসক্রিপশন সম্পূর্ণ হয়েছে। রোগ: ${data.diseaseName || 'অজানা'}. `;
                    try {
                        const meds = JSON.parse(data.medications);
                        if (meds.length > 0) {
                            speechText += `ঔষধসমূহ: `;
                            meds.forEach((med) => {
                                speechText += `${med.name}, ${med.dosage}, ${med.frequency}. `;
                            });
                        }
                        speakText(speechText, 'bn');
                    } catch (e) {
                        console.log('Error parsing medications:', e);
                    }
                }
            } else {
                const errorMsg = data.message || 'Upload failed';
                alert('❌ ' + errorMsg);
            }
        } catch (error) {
            console.error('Upload error:', error);
            alert('❌ Network error. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto">
            <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
                <h2 className="text-2xl font-bold text-gray-800 mb-6">📸 Upload Prescription</h2>

                <div className="mb-6">
                    {preview ? (
                        <div className="relative">
                            <img src={preview} alt="Preview" className="w-full rounded-lg border border-gray-200" />
                            <button
                                onClick={() => {
                                    setPreview(null);
                                    setImage(null);
                                    setResult(null);
                                }}
                                className="absolute top-2 right-2 bg-red-500 text-white px-3 py-1 rounded-lg text-sm hover:bg-red-600"
                            >
                                Remove
                            </button>
                        </div>
                    ) : (
                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center hover:border-blue-500 transition-colors">
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleImageChange}
                                className="hidden"
                                id="image-upload"
                            />
                            <label htmlFor="image-upload" className="cursor-pointer">
                                <span className="text-6xl block mb-4">📷</span>
                                <p className="text-gray-600">Upload a prescription image</p>
                                <p className="text-sm text-gray-400">JPG, PNG, or PDF</p>
                            </label>
                        </div>
                    )}
                </div>

                <button
                    onClick={handleUpload}
                    disabled={!image || loading}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-medium transition-colors disabled:bg-gray-400"
                >
                    {loading ? 'Processing...' : 'Upload & Process'}
                </button>

                {result && (
                    <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                        <h3 className="font-semibold text-green-800 mb-2">✅ Prescription Processed!</h3>
                        <p className="text-sm text-gray-600">Disease: <strong>{result.diseaseName || 'Unknown'}</strong></p>
                        <p className="text-sm text-gray-600">Status: <strong>{result.status || 'PENDING'}</strong></p>

                        {result.medications && (
                            <div className="mt-3">
                                <p className="text-sm font-semibold text-gray-700">💊 Medications:</p>
                                <div className="mt-1 space-y-2">
                                    {JSON.parse(result.medications || '[]').map((med, idx) => (
                                        <MedicationCard key={idx} med={med} />
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="mt-3 flex flex-wrap gap-2">
                            <button
                                onClick={() => {
                                    let speechText = `প্রেসক্রিপশন সম্পূর্ণ হয়েছে। রোগ: ${result.diseaseName || 'অজানা'}. `;
                                    if (result.medications) {
                                        try {
                                            const meds = JSON.parse(result.medications);
                                            speechText += `ঔষধসমূহ: `;
                                            meds.forEach((med) => {
                                                speechText += `${med.name}, ${med.dosage}, ${med.frequency}. `;
                                            });
                                        } catch (e) {}
                                    }
                                    speakText(speechText, 'bn');
                                }}
                                className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm"
                            >
                                🔊 বাংলায় শুনুন
                            </button>
                            <button
                                onClick={() => window.location.href = '/patient'}
                                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm"
                            >
                                Go to Dashboard
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default UploadPrescription;