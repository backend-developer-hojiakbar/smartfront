import logging
import asyncio
import requests
from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup
from telegram.ext import Application, CommandHandler, ContextTypes, MessageHandler, filters, CallbackQueryHandler
import json
import os
from urllib.parse import urlparse, parse_qs

# Enable logging
logging.basicConfig(
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    level=logging.INFO
)
logger = logging.getLogger(__name__)

# Bot token
BOT_TOKEN = "8380253670:AAGdoT2SRVpmHHu47s_ZHF_3l9fuURA-Uo4"

# API base URL
API_BASE_URL = "http://127.0.0.1:8000/api"

class WasteBinBot:
    def __init__(self):
        self.bot_token = BOT_TOKEN
        self.api_base_url = API_BASE_URL
        # Superadmin credentials based on the backend code
        self.admin_username = "superadmin"
        self.admin_password = "123"
        self.api_token = None
        # We'll initialize the token when needed in async methods
    
    async def ensure_authenticated(self):
        """Ensure we have a valid authentication token"""
        if not self.api_token:
            await self.login_admin()
        else:
            # Test if the token is still valid
            headers = self.get_auth_headers()
            try:
                response = requests.get(f"{self.api_base_url}/validate-token/", headers=headers)
                if response.status_code != 200:
                    # Token might be expired, re-login
                    await self.login_admin()
            except:
                # If validation fails, try to login again
                await self.login_admin()
    
    async def login_admin(self):
        """Login as superadmin to get API token"""
        try:
            login_data = {
                "login": self.admin_username,
                "password": self.admin_password
            }
            response = requests.post(f"{self.api_base_url}/auth/login/", json=login_data)
            if response.status_code == 200:
                data = response.json()
                if 'token' in data:
                    self.api_token = data['token']
                    logger.info("Successfully logged in as superadmin")
                else:
                    logger.error("Login successful but no token returned")
            else:
                logger.error(f"Admin login failed: {response.status_code} - {response.text}")
        except Exception as e:
            logger.error(f"Exception during admin login: {e}")
    
    def get_auth_headers(self):
        """Get headers with authentication token"""
        headers = {
            'Content-Type': 'application/json'
        }
        if self.api_token:
            headers['Authorization'] = f'Token {self.api_token}'
        return headers
    
    async def start(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle /start command"""
        if update.message:
            user = update.effective_user
            # Extract bin ID from command arguments
            bin_id = context.args[0] if context.args else None
            
            if bin_id:
                # Get bin details from API
                bin_details = await self.get_bin_details(bin_id)
                if bin_details:
                    # Send bin information to user
                    await self.send_bin_info(update, bin_details)
                    
                    # Ask user to send a photo
                    await update.message.reply_text(
                        f"Konteyner: {bin_details.get('address', 'Noma\'lum')}\n\n"
                        f"Rasm yuboring iltimos!"
                    )
                    
                    # Store bin ID in user context for later use
                    if context.user_data is not None:
                        context.user_data['current_bin_id'] = bin_id
                else:
                    await update.message.reply_text(
                        f"Kechirasiz, bunday ID li konteyner topilmadi: {bin_id}"
                    )
            else:
                await update.message.reply_html(
                    f"Assalomu alaykum {user.mention_html() if user else 'Foydalanuvchi'}!\n\n"
                    f"QR kod orqali konteynerni aniqlash uchun quyidagi link orqali kirishingiz mumkin:\n"
                    f"https://t.me/tozafargonabot\n\n"
                    f"Konteyner ID: Noma\'lum\n\n"
                    f"Konteynerni aniqlash uchun /scan komandasini yuboring yoki QR kodni skaner qiling."
                )

    async def handle_qr_scan(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle QR code scanning - this will be triggered when user sends a message with bin ID"""
        if update.message:
            message_text = update.message.text
            if message_text:
                # Check if message contains a bin ID (either as a direct ID or in a URL)
                bin_id = self.extract_bin_id_from_message(message_text)
                
                if bin_id:
                    # Get bin details from API
                    bin_details = await self.get_bin_details(bin_id)
                    if bin_details:
                        # Send bin information to user
                        await self.send_bin_info(update, bin_details)
                        
                        # Ask user to send a photo
                        await update.message.reply_text(
                            f"Konteyner: {bin_details.get('address', 'Noma\'lum')}\n\n"
                            f"Rasm yuboring iltimos!"
                        )
                        
                        # Store bin ID in user context for later use
                        if context.user_data is not None:
                            context.user_data['current_bin_id'] = bin_id
                    else:
                        await update.message.reply_text(
                            f"Kechirasiz, bunday ID li konteyner topilmadi: {bin_id}"
                        )
                else:
                    await update.message.reply_text(
                        "Iltimos, QR kodni skaner qiling yoki konteyner ID sini kiriting.\n"
                        "QR kodni skaner qilish uchun kamerangizdan foydalaning va QR kodga yo'naltiring."
                    )

    def extract_bin_id_from_message(self, message: str):
        """Extract bin ID from message text (could be a direct ID or URL with ID)"""
        if not message:
            return None
        # Check if message is a URL containing bin ID
        if 'http' in message.lower():
            try:
                parsed_url = urlparse(message)
                query_params = parse_qs(parsed_url.query)
                # Look for bin_id in query parameters
                if 'bin_id' in query_params:
                    return query_params['bin_id'][0]
                elif 'id' in query_params:
                    return query_params['id'][0]
            except Exception as e:
                logger.error(f"Error parsing URL: {e}")
        
        # Check if message is a direct bin ID (UUID format)
        if len(message) == 36 and message.count('-') == 4:  # UUID format
            return message
        
        # If message contains a URL path with ID
        if '/waste-bins/' in message:
            parts = message.split('/waste-bins/')
            if len(parts) > 1:
                bin_id = parts[1].split('/')[0].split('?')[0].split('#')[0]  # Extract ID from path
                return bin_id
        
        return None

    async def get_bin_details(self, bin_id: str):
        """Get bin details from API"""
        await self.ensure_authenticated()  # Ensure we're logged in
        try:
            headers = self.get_auth_headers()
            
            # First try the specific bin endpoint
            response = requests.get(f"{self.api_base_url}/waste-bins/{bin_id}/", headers=headers)
            
            # If unauthorized, try to re-login and get a new token
            if response.status_code == 401:
                logger.info("Token expired, re-logging in as superadmin")
                await self.login_admin()
                headers = self.get_auth_headers()
                response = requests.get(f"{self.api_base_url}/waste-bins/{bin_id}/", headers=headers)
            
            if response.status_code == 200:
                return response.json()
            elif response.status_code == 404:
                # Bin not found
                return None
            else:
                # Other error
                logger.error(f"Error getting bin details: {response.status_code} - {response.text}")
                return None
        except Exception as e:
            logger.error(f"Exception getting bin details: {e}")
            return None

    async def send_bin_info(self, update: Update, bin_details: dict):
        """Send bin information to user"""
        if update.message:
            message = (
                f"📦 <b>Konteyner Ma'lumotlari:</b>\n\n"
                f"📍 <b>Manzil:</b> {bin_details.get('address', 'Noma\'lum')}\n"
                f"🏷️ <b>ID:</b> {bin_details.get('id', 'Noma\'lum')}\n"
                f"📊 <b>To'ldirish darajasi:</b> {bin_details.get('fill_level', 0)}%\n"
                f"🚦 <b>Status:</b> {'To\'la' if bin_details.get('is_full', False) else 'Bo\'sh'}\n"
                f"🏢 <b>Toza hudud:</b> {bin_details.get('toza_hudud', 'Noma\'lum')}\n\n"
                f"Rasm yuboring iltimos!"
            )
            await update.message.reply_text(message, parse_mode='HTML')

    async def handle_photo(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle photo upload and update bin status"""
        if update.message:
            user = update.effective_user
            if update.message.photo:
                photo = update.message.photo[-1]  # Get the highest resolution photo
                
                # Get the file from Telegram
                file = await context.bot.get_file(photo.file_id)
                
                # Download the photo
                photo_bytes = await file.download_as_bytearray()
                
                # Find the bin ID from context
                bin_id = None
                if context.user_data:
                    bin_id = context.user_data.get('current_bin_id')
                
                if not bin_id:
                    # Try to find bin ID from recent command or message
                    await update.message.reply_text(
                        "Kechirasiz, konteyner ID sini aniqlay olmadik.\n"
                        "Iltimos, QR kodni skaner qiling yoki /scan komandasini bosing."
                    )
                    return
                
                # Get current bin details
                current_bin = await self.get_bin_details(bin_id)
                if not current_bin:
                    await update.message.reply_text("Kechirasiz, konteyner ma'lumotlarini olib kelolmadik.")
                    return
                
                # Update bin status to full using the API
                updated_bin = await self.update_bin_to_full(bin_id, current_bin)
                
                if updated_bin:
                    # Send success message
                    await update.message.reply_text(
                        f"✅ Rasm qabul qilindi!\n\n"
                        f"📦 <b>Konteyner:</b> {updated_bin.get('address', 'Noma\'lum')}\n"
                        f"🚦 <b>Yangi status:</b> To'la\n"
                        f"📊 <b>To'ldirish darajasi:</b> 100%\n\n"
                        f"Ko'rsatmalar bo'yicha tashakkur!"
                    )
                    
                    # Notify admin about the new full bin
                    await self.notify_admins(bin_id, updated_bin, user)
                else:
                    await update.message.reply_text(
                        "Kechirasiz, konteyner statusini yangilay olmadik. Iltimos, keyinroq qayta urinib ko'ring."
                    )

    async def update_bin_to_full(self, bin_id: str, current_bin: dict):
        """Update bin status to full"""
        await self.ensure_authenticated()  # Ensure we're logged in
        try:
            # For the PUT request, we need to send only the fields that need to be updated
            # The location should be sent as the location ID (primary key) for the OneToOneField
            updated_data = {
                'is_full': True,
                'fill_level': 100,
                # For update, we should send the location ID rather than the full object
                # Get the location ID from the current bin
                'location': current_bin.get('location_id') or \
                           (current_bin.get('location', {}).get('id') if isinstance(current_bin.get('location'), dict) else None) or \
                           current_bin.get('location'),  # fallback to whatever location value exists
                'address': current_bin.get('address', ''),
                'google_maps_url': current_bin.get('google_maps_url', ''),
                'image_url': current_bin.get('image_url', ''),
                'organization': current_bin.get('organization_id') or current_bin.get('organization'),
                # Include other optional fields that might be important to maintain consistency
                'toza_hudud': current_bin.get('toza_hudud', ''),
                'fill_rate': current_bin.get('fill_rate', 0),
                'last_analysis': current_bin.get('last_analysis', ''),
                'device_health': current_bin.get('device_health', {}),
                'image_source': current_bin.get('image_source', 'CCTV'),
                'camera_url': current_bin.get('camera_url', ''),
                'bin_type': current_bin.get('bin_type', 'REGULAR')
            }
            
            # Remove any None values to avoid validation issues
            updated_data = {k: v for k, v in updated_data.items() if v is not None}
            
            # Update bin via API
            headers = self.get_auth_headers()
            
            response = requests.put(
                f"{self.api_base_url}/waste-bins/{bin_id}/",
                json=updated_data,
                headers=headers
            )
            
            if response.status_code in [200, 201]:
                logger.info(f"Successfully updated bin {bin_id} to full status")
                # Return the updated bin information by fetching it again
                return await self.get_bin_details(bin_id)
            else:
                logger.error(f"Error updating bin: {response.status_code}, {response.text}")
                return None
        except Exception as e:
            logger.error(f"Exception updating bin: {e}")
            return None

    async def notify_admins(self, bin_id: str, bin_details: dict, user):
        """Notify admins about the full bin"""
        try:
            # In a real implementation, you would notify admins
            # For now, just log the information
            logger.info(f"Admin notification: Bin {bin_id} is now full. Reported by user {user.id if user else 'Unknown'}")
            
            # You could send a message to a specific admin group/chat
            # await context.bot.send_message(chat_id=ADMIN_CHAT_ID, text=message)
        except Exception as e:
            logger.error(f"Error notifying admins: {e}")

    async def scan_command(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle /scan command"""
        if update.message:
            await update.message.reply_text(
                "📸 QR kodni skaner qilish uchun kamerangizdan foydalaning.\n\n"
                "1. QR kodga kamerangizni yo'naltiring\n"
                "2. Skaner tugmasini bosing\n"
                "3. Bot avtomatik ravishda konteynerni aniqlaydi\n"
                "4. So'ralgan rasmiyosni yuboring"
            )

    async def help_command(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle /help command"""
        if update.message:
            help_text = (
                "🤖 <b>Toza Farqona Bot Yordami</b>\n\n"
                "Bu bot orqali konteynerlarni boshqarishingiz mumkin:\n\n"
                "🔗 <b>QR kod orqali kirish:</b>\n"
                "• QR kodni skaner qiling\n"
                "• Bot avtomatik ravishda konteynerni aniqlaydi\n\n"
                "📷 <b>Rasm yuborish:</b>\n"
                "• To'ldi deb xabar berish uchun rasm yuboring\n"
                "• Bot konteyner statusini yangilaydi\n\n"
                "📋 <b>Mavjud komandalar:</b>\n"
                "/start - Botni ishga tushirish\n"
                "/scan - QR kod skaner qilish bo'yicha ko'rsatma\n"
                "/help - Yordam ko'rsatish"
            )
            await update.message.reply_text(help_text, parse_mode='HTML')

def main():
    """Start the bot"""
    # Create bot instance
    waste_bot = WasteBinBot()
    
    # Create application
    application = Application.builder().token(BOT_TOKEN).build()
    
    # Add handlers
    application.add_handler(CommandHandler("start", waste_bot.start))
    application.add_handler(CommandHandler("scan", waste_bot.scan_command))
    application.add_handler(CommandHandler("help", waste_bot.help_command))
    
    # Handle text messages (for QR codes/IDs)
    application.add_handler(MessageHandler(filters.TEXT & ~filters.COMMAND, waste_bot.handle_qr_scan))
    
    # Handle photos
    application.add_handler(MessageHandler(filters.PHOTO, waste_bot.handle_photo))
    
    # Run the bot
    logger.info("Bot is starting...")
    application.run_polling(allowed_updates=Update.ALL_TYPES)

if __name__ == '__main__':
    main()